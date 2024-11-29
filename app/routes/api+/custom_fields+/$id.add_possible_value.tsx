import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {JsonArray, JsonObject} from '@prisma/client/runtime/library'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

const AddPossibleValueSchema = z.object({
	value: z.string(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: customFieldId} = params
	invariantResponse(customFieldId, 'Custom Field ID is required', {status: 400})

	const customField = await prisma.customField.findUnique({
		where: {id: customFieldId, clientId},
		select: {id: true, defaultData: true},
	})

	invariantResponse(customField, 'Custom Field not found', {status: 404})

	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: AddPossibleValueSchema})

	if (submission.status !== 'success') {
		throw data(
			{status: 'error', result: submission.reply()},
			{
				headers: await createToastHeaders({
					status: 'error',
					description: 'Error adding option',
				}),
				status: submission.status === 'error' ? 500 : 200,
			},
		)
	}

	const {value} = submission.value
	const existingPossibleValues =
		((customField.defaultData as JsonObject).possibleValues as JsonArray) ?? []
	const newPossibleValues = [...existingPossibleValues, {value: value}]
	const newDefaultData = JSON.stringify({
		...(customField.defaultData as JsonObject),
		possibleValues: newPossibleValues,
	})

	await prisma.customField
		.update({
			where: {id: customFieldId},
			data: {defaultData: newDefaultData},
		})
		.catch(async err => {
			throw data(
				{status: 'error', result: err.message},
				{
					headers: await createToastHeaders({
						status: 'error',
						description: 'Error adding option',
					}),
					status: 500,
				},
			)
		})

	return data(
		{status: 'success', result: 'Succesfully added new option'},
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Succesfully added new option',
			}),
		},
	)
}
