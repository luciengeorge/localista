import {invariantResponse} from '@epic-web/invariant'
import {ViewFieldType} from '@prisma/client'
import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {camelCase} from 'change-case'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

import {parseWithZod} from '@conform-to/zod'
import {type ShouldRevalidateFunction} from '@remix-run/react'
import {z} from 'zod'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {validatePostRequest} from '~/utils/forms.server'

const GuestViewFormSchema = z.object({
	guestId: z.string(),
	eventId: z.string(),
})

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

	const guestView = await prisma.miniGuestForm.findUnique({
		where: {id: miniGuestFormId, event: {clientId}},
		select: {
			eventId: true,
			event: {
				select: {
					clientId: true,
				},
			},
			fields: {
				select: {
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
			},
		},
	})
	invariantResponse(guestView, 'View not found', {status: 404})

	const customFieldIds = guestView.fields
		.filter(field => field.fieldType === ViewFieldType.CUSTOM)
		.map(field => field.customFieldId)
		.filter((id): id is string => id !== null)

	const contact = await prisma.contact.findUnique({
		where: {
			clientId: guestView.event.clientId,
			id: contactId,
		},
		select: {
			id: true,
			...guestView.fields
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
	const customFields = await prisma.customField.findMany({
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
	invariantResponse(contact, 'Contact not found', {status: 404})

	return data({
		contact,
		customFields,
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
		schema: GuestViewFormSchema.superRefine(async (data, ctx) => {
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
