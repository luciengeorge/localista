import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {camelCase, capitalCase} from 'change-case'
import {requireUser} from '~/utils/auth.server'
import {CustomFieldEditSchema} from '~/utils/customFields/schemas'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const {id} = params
	invariantResponse(id, 'Missing custom field id', {status: 400})
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: CustomFieldEditSchema.transform((data, _) => {
			const label = capitalCase(data.label.trim())
			const name = camelCase(label)
			return {
				id,
				label,
				name,
			}
		}),
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}

	const {id: customFieldId, label, name} = submission.value
	await prisma.customField
		.update({
			where: {id: customFieldId},
			data: {label, name},
		})
		.catch(() => {
			return data(
				{
					status: 'error',
					result: submission.reply({
						formErrors: ['Something went wrong. Please try again.'],
					}),
				} as const,
				{status: 500},
			)
		})

	return data(
		{
			status: 'success',
			result: submission.value,
		} as const,
		{status: 200},
	)
}
