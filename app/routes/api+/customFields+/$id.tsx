import {requireUser} from '@/utils/auth/auth.server'
import {CustomFieldEditSchema} from '@/utils/custom-field/schema'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {camelCase, capitalCase} from 'change-case'
import {data} from 'react-router'
import type {Route} from './+types/$id'

export async function action({request, params}: Route.ActionArgs) {
	await requireUser(request)
	const {id} = params
	invariantResponse(id, 'Missing custom field id', {status: 400})
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {
		schema: CustomFieldEditSchema.transform((data, _) => {
			const name = camelCase(data.label.trim())
			const label = capitalCase(data.label.trim())
			return {
				name,
				label,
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

	const {label, name} = submission.value
	await prisma.customField
		.update({
			where: {id},
			data: {name, label},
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
