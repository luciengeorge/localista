import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {parseCustomFieldData} from '~/utils/custom-field/custom_field'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/$id.addPossibleValue'

const AddPossibleValueSchema = z.object({
	value: z.string(),
})

export async function action({request, params}: Route.ActionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: customFieldId} = params
	invariantResponse(customFieldId, 'Custom Field ID is required', {status: 400})

	const customField = await prisma.customField.findUnique({
		where: {id: customFieldId, clientId},
		select: {id: true, datatype: true, defaultData: true},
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
	const fieldData = parseCustomFieldData(customField)
	if (fieldData.datatype !== 'SELECT' && fieldData.datatype !== 'MULTICHOICE') {
		throw data(
			{
				status: 'error',
				result: 'Custom Field is not a select/multichoice field',
			},
			{
				headers: await createToastHeaders({
					status: 'error',
					description: 'Custom Field is not a select/multichoice field',
				}),
				status: 400,
			},
		)
	}
	fieldData.possibleValues.push({value})

	await prisma.customField
		.update({
			where: {id: customFieldId},
			data: {defaultData: {possibleValues: fieldData.possibleValues}},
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
		{status: 'success', result: value},
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Succesfully added new option',
			}),
		},
	)
}
