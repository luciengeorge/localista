import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/route'

export const CreateFormStepSchema = z.object({
	title: z.string().nullable().optional(),
	subTitle: z.string().nullable().optional(),
})

export async function action({request, params}: Route.ActionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: registrationFormId} = params
	invariantResponse(registrationFormId, 'Registration form ID is required', {
		status: 400,
	})
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {schema: CreateFormStepSchema})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'error',
					description: 'Failed to add a new step',
				}),
			},
		)
	}

	const {title, subTitle} = submission.value

	const registrationForm = await prisma.registrationForm.findUnique({
		where: {
			id: registrationFormId,
			event: {clientId},
		},
		select: {
			id: true,
			steps: {
				select: {
					id: true,
					number: true,
				},
			},
		},
	})

	invariantResponse(registrationForm, 'Registration form not found', {
		status: 404,
	})

	const highestStepNumber = registrationForm.steps
		.sort((a, b) => b.number - a.number)
		.at(0)?.number
	const nextStepNumber = highestStepNumber ? highestStepNumber + 1 : 1

	await prisma.formStep
		.create({
			data: {
				formId: registrationForm.id,
				title: title ?? 'Are you going?',
				subTitle: subTitle,
				number: nextStepNumber,
			},
		})
		.catch(async err => {
			throw data(
				{
					status: 'error',
					result: err.message,
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						description: 'Failed to add a new step',
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: 'Step added successfully',
			stepNumber: nextStepNumber,
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Step added successfully',
			}),
		},
	)
}
