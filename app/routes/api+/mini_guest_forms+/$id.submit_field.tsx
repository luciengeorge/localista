import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {CustomFieldDataType} from '@prisma/client'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {
	upsertCustomField,
	type UpsertCustomFieldArgs,
} from '~/utils/custom_field/custom_field.server'
import {CustomFieldDataSchema} from '~/utils/custom_field/schema'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

const MiniGuestFormSubmitSchema = z.object({
	name: z.string(),
	value: z.any(),
	guestId: z.string(),
	customType: z.nativeEnum(CustomFieldDataType).optional(),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {
			client: {id: clientId},
		} = await requireUser(request)
		const formId = params.id
		invariantResponse(formId, 'Mini Form ID missing', {status: 400})

		const miniGuestForm = await prisma.miniGuestForm.findUnique({
			where: {id: formId, event: {clientId}},
		})
		invariantResponse(miniGuestForm, 'Mini Form not found', {status: 404})

		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {
			schema: MiniGuestFormSubmitSchema.transform(data => {
				if (data.name === 'rating') {
					return {...data, value: parseInt(data.value)}
				} else {
					return data
				}
			}),
		})

		if (submission.status !== 'success') {
			return await getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
				toast: {
					description: 'Invalid data',
				},
			})
		}

		const {customType, name, value, guestId} = submission.value

		const contactId = (
			await prisma.guest.findUnique({
				where: {id: guestId, event: {clientId}},
				select: {contactId: true},
			})
		)?.contactId
		invariantResponse(contactId, 'Contact not found', {status: 404})

		if (customType) {
			const parsedCustomField = CustomFieldDataSchema.parse({
				name,
				datatype: customType,
				value,
			})
			const args: UpsertCustomFieldArgs = {
				customFields: [parsedCustomField],
				clientId,
				dbContactId: contactId,
				selectCustomFieldValues: new Map(),
			}
			await upsertCustomField(args)
		} else {
			await prisma.contact.update({
				where: {id: contactId},
				data: {
					[name]: value,
				},
			})
		}

		return await getData({
			status: 'success',
			toast: {
				description: 'Contact Updated',
			},
		})
	} catch (error) {
		console.error(error)
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			toast: {
				title: 'Something went wrong',
				description: 'Something went wrong while handling your request',
			},
		})
	}
}
