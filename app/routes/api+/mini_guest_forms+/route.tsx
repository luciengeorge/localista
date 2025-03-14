import {parseWithZod} from '@conform-to/zod'
import {ContactCoreField} from '@prisma/client'
import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {serialize} from '~/routes/events+/$id+/guests'
import {requireUser} from '~/utils/auth/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {toSentence} from '~/utils/misc/array'
import {getReferrerUrl} from '~/utils/web-http/request.server'

export const CoreFieldSchema = z.nativeEnum(ContactCoreField)

export const MiniGuestFormFieldSchema = z.discriminatedUnion('fieldType', [
	z.object({
		fieldType: z.literal('CORE'),
		coreField: CoreFieldSchema,
		order: z.number().optional(),
	}),
	z.object({
		fieldType: z.literal('CUSTOM'),
		customFieldId: z.string(),
		order: z.number().optional(),
	}),
])

export const MiniGuestFormSchema = z.object({
	title: z.string().min(1, 'Title is required'),
	eventId: z.string(),
	guestId: z.string(),
	fields: z
		.array(MiniGuestFormFieldSchema)
		.min(1, 'At least one field is required'),
	showRating: z.boolean(),
})

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const customFields = await prisma.customField.findMany({
		where: {
			clientId: client.id,
		},
	})
	return {customFields}
}

export async function action({request}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const {tab, q} = Object.fromEntries(
		getReferrerUrl(request).searchParams.entries(),
	)

	const submission = await parseWithZod(formData, {
		schema: MiniGuestFormSchema.superRefine(async (data, ctx) => {
			const existingGuestView = await prisma.miniGuestForm.findFirst({
				where: {title: data.title, eventId: data.eventId},
				select: {id: true},
			})
			if (existingGuestView?.id) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Title already taken',
					path: ['title'],
				})
				return z.NEVER
			}

			const customFieldIds = data.fields
				.filter(
					(field): field is {fieldType: 'CUSTOM'; customFieldId: string} =>
						field.fieldType === 'CUSTOM',
				)
				.map(field => field.customFieldId)

			if (customFieldIds.length > 0) {
				const existingCustomFields = await prisma.customField.findMany({
					where: {
						id: {in: customFieldIds},
						clientId: client.id,
					},
					select: {id: true},
				})

				const existingIds = new Set(existingCustomFields.map(cf => cf.id))
				const invalidIds = customFieldIds.filter(id => !existingIds.has(id))

				if (invalidIds.length > 0) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'One or more custom fields do not exist',
						path: ['fields'],
					})
					return z.NEVER
				}
			}

			const coreFields = new Set<string>()
			const customFields = new Set<string>()

			for (const field of data.fields) {
				if (field.fieldType === 'CORE') {
					if (coreFields.has(field.coreField)) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: 'Duplicate core field selected',
							path: ['fields'],
						})
						return z.NEVER
					}
					coreFields.add(field.coreField)
				} else {
					if (customFields.has(field.customFieldId)) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: 'Duplicate custom field selected',
							path: ['fields'],
						})
						return z.NEVER
					}
					customFields.add(field.customFieldId)
				}
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		const reply = submission.reply()
		return data(
			{
				status: 'error',
				result: reply,
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: toSentence(
						reply.error?.errors || ['Something went wrong'],
					),
				}),
			},
		)
	}

	const {title, eventId, guestId, fields} = submission.value

	try {
		await prisma.$transaction(async tx => {
			const miniGuestForm = await tx.miniGuestForm.create({
				data: {
					title,
					eventId,
				},
			})

			await tx.miniGuestFormField.createMany({
				data: fields.map(field => {
					if (field.fieldType === 'CORE') {
						return {
							formId: miniGuestForm.id,
							fieldType: 'CORE',
							coreField: field.coreField,
						}
					} else {
						return {
							formId: miniGuestForm.id,
							fieldType: 'CUSTOM',
							customFieldId: field.customFieldId,
						}
					}
				}),
			})
		})

		return await redirectWithToast(
			`/events/${eventId}/guests/${guestId}${serialize({tab, q, detailsTab: title})}`,
			{
				status: 'success',
				description: 'Form created successfully',
			},
		)
	} catch (error) {
		console.error('Failed to create form:', error)
		return data(
			{
				status: 'error',
				result: {
					status: 'error',
					errors: [{message: 'Failed to create form'}],
				},
			} as const,
			{
				status: 500,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Something went wrong',
				}),
			},
		)
	}
}
