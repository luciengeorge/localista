import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {GuestPlusOneSchema} from '~/utils/guests/schemas'
import type {Route} from './+types/plusOnes'

export async function action({request, params}: Route.ActionArgs) {
	const {id} = params
	invariantResponse(id, 'Guest ID is required', {status: 400})

	await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: GuestPlusOneSchema})
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: "There was an error updating the guest's plus ones",
				}),
			},
		)
	}

	const {intent} = submission.value
	const guest =
		intent === 'increment'
			? await prisma.guest.update({
					where: {id},
					select: {plusOnes: true},
					data: {
						plusOnes: {
							increment: 1,
						},
					},
				})
			: await prisma.guest.update({
					where: {id},
					select: {plusOnes: true},
					data: {
						plusOnes: {
							decrement: 1,
						},
					},
				})

	return data({status: 'success', result: {plusOnes: guest.plusOnes}} as const)
}
