import {invariantResponse} from '@epic-web/invariant'
import {CustomFieldDataType, ViewFieldType} from '@prisma/client'
import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {camelCase} from 'change-case'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'

import {parseWithZod} from '@conform-to/zod'
import {type ShouldRevalidateFunction} from '@remix-run/react'
import {z} from 'zod'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

const miniGuestFormFormSchema = z.object({
	guestId: z.string(),
	eventId: z.string(),
})

function normalizeFieldName(name: string) {
	return camelCase(name.trim())
}

export const shouldRevalidate: ShouldRevalidateFunction = () => false

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const miniGuestFormId = params.id
	const url = new URL(request.url)
	const searchParams = url.searchParams
	const contactId = searchParams.get('contactId')
	invariantResponse(miniGuestFormId, 'ID is required', {status: 400})
	invariantResponse(contactId, 'Contact ID is required', {status: 400})

	const miniGuestForm = await prisma.miniGuestForm.findUnique({
		where: {id: miniGuestFormId, event: {clientId}},
		select: {
			title: true,
			showRating: true,
			eventId: true,
			event: {
				select: {
					clientId: true,
				},
			},
			fields: {
				select: {
					id: true,
					fieldType: true,
					customFieldId: true,
					coreField: true,
					customField: {
						select: {
							id: true,
							name: true,
							label: true,
							datatype: true,
						},
					},
				},
				orderBy: {
					createdAt: 'asc',
				},
			},
		},
	})
	invariantResponse(miniGuestForm, 'Form not found', {status: 404})

	const contact = await prisma.contact.findUnique({
		where: {
			clientId: miniGuestForm.event.clientId,
			id: contactId,
		},
		select: {
			id: true,
			...miniGuestForm.fields
				.filter(field => field.fieldType === ViewFieldType.CORE)
				.reduce(
					(acc, field) => ({
						...acc,
						[camelCase(field.coreField?.toLowerCase() ?? '')]: true,
					}),
					{},
				),
		},
	})

	const coreFormfields = miniGuestForm.fields.filter(
		field => field.fieldType === ViewFieldType.CORE,
	)

	const coreFields = coreFormfields.map(f => {
		const fieldName = normalizeFieldName(
			f.coreField ?? '',
		) as keyof typeof contact
		return {
			fieldId: f.id,
			name: fieldName,
			value: contact && fieldName ? contact[fieldName] : '',
			coreField: f.coreField,
		}
	})

	const customFormFields = miniGuestForm.fields.filter(
		field => field.fieldType === ViewFieldType.CUSTOM,
	)
	const customFieldIds = customFormFields
		.map(field => field.customFieldId)
		.filter((id): id is string => id !== null)

	const customFields = (
		await prisma.customField.findMany({
			where: {
				id: {
					in: customFieldIds,
				},
			},
			select: {
				id: true,
				name: true,
				label: true,
				datatype: true,
				defaultData: true,
				contactCustomFields: {
					select: {
						data: true,
						id: true,
						contactId: true,
						customFieldId: true,
					},
					where: {
						contactId,
					},
				},
			},
		})
	).map(f => {
		const value = (
			f.contactCustomFields[0]?.data as unknown as {
				value: string | number | boolean | undefined
			}
		)?.value
		return {
			id: f.id,
			fieldId: customFormFields.find(field => field.customFieldId === f.id)?.id,
			name: f.name,
			customFieldId: f.id,
			customFieldData:
				f.datatype === CustomFieldDataType.MONEY
					? {
							datatype: f.datatype,
							currency:
								typeof f.defaultData === 'object' &&
								f.defaultData &&
								'currency' in f.defaultData
									? (f.defaultData.currency as string | undefined)
									: undefined,
							value: value as number | undefined,
						}
					: f.datatype === CustomFieldDataType.SELECT ||
						  f.datatype === CustomFieldDataType.MULTICHOICE
						? {
								datatype: f.datatype,
								possibleValues:
									typeof f.defaultData === 'object' &&
									f.defaultData &&
									'possibleValues' in f.defaultData
										? (f.defaultData.possibleValues as {value: string}[])
										: [],
								value: value as string | undefined,
							}
						: f.datatype === CustomFieldDataType.NUMBER
							? {
									datatype: f.datatype,
									value: value as number | undefined,
								}
							: f.datatype === CustomFieldDataType.BOOLEAN
								? {
										datatype: f.datatype,
										value: value as boolean | undefined,
									}
								: [
											CustomFieldDataType.DATETIME,
											CustomFieldDataType.EMAIL,
											CustomFieldDataType.URL,
											CustomFieldDataType.TEXT,
											CustomFieldDataType.TEXTLARGE,
											CustomFieldDataType.PHONE,
									  ].includes(f.datatype)
									? {
											datatype: f.datatype,
											value: value as string | undefined,
										}
									: {
											datatype: f.datatype,
											value: undefined,
										},
		}
	})
	invariantResponse(contact, 'Contact not found', {status: 404})
	const fieldIdsOrder = miniGuestForm.fields.map(f => f.id)
	return data({
		title: miniGuestForm.title,
		showRating: miniGuestForm.showRating,
		coreFields: coreFields.map(f => ({
			...f,
			order: fieldIdsOrder.indexOf(f.fieldId) + 1,
		})),
		customFields: customFields.map(f => ({
			...f,
			order: fieldIdsOrder.indexOf(f.fieldId ?? '') + 1,
		})),
	})
}

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const miniGuestFormId = params.id
	invariantResponse(miniGuestFormId, 'ID is required', {status: 400})

	const submission = await parseWithZod(formData, {
		schema: miniGuestFormFormSchema.superRefine(async (data, ctx) => {
			const event = await prisma.event.findUnique({
				where: {id: data.eventId, clientId},
				select: {id: true},
			})
			if (!event) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: "Event doesn't exist",
				})
				return z.NEVER
			}
		}),
		async: true,
	})
	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
			headers: await createToastHeaders({
				title: 'Error',
				description: 'We were not able to delete your view',
				status: 'error',
			}),
		})
	}

	const {eventId, guestId} = submission.value

	await prisma.miniGuestForm
		.delete({
			where: {
				id: miniGuestFormId,
				event: {clientId},
			},
		})
		.catch(async () => {
			throw data({status: 'error'} as const, {
				headers: await createToastHeaders({
					title: 'Error',
					description: 'We were not able to delete your view',
					status: 'error',
				}),
			})
		})

	return redirectWithToast(
		`/events/${eventId}/guests/${guestId}?detailsTab=about`,
		{
			status: 'success',
			description: 'View successfully deleted',
		},
	)
}
