import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {ReviewStatus} from '@prisma/client'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {ReviewGuestSchema} from '~/utils/guests/schemas'

export async function action({request, params}: ActionFunctionArgs) {
	const {id: guestId} = params
	invariantResponse(guestId, 'Guest ID is required', {status: 400})

	const {user} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {
		schema: ReviewGuestSchema,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {reviewStatus} = submission.value
	switch (reviewStatus) {
		case 'approved':
			await prisma.guest
				.update({
					where: {id: guestId},
					data: {
						reviewStatus: ReviewStatus.APPROVED,
						reviewedAt: new Date(),
						reviewedById: user.id,
					},
				})
				.catch(error => {
					console.error(error)
					return data(
						{
							status: 'error',
							result: submission.reply({
								formErrors: ['Error approving guest'],
							}),
						} as const,
						{status: 500},
					)
				})
			break
		case 'rejected':
			await prisma.guest
				.update({
					where: {id: guestId},
					data: {
						reviewStatus: ReviewStatus.REJECTED,
						reviewedAt: new Date(),
						reviewedById: user.id,
					},
				})
				.catch(error => {
					console.error(error)
					return data(
						{
							status: 'error',
							result: submission.reply({
								formErrors: ['Error rejecting guest'],
							}),
						} as const,
						{status: 500},
					)
				})
			break
		default:
			return data(
				{
					status: 'error',
					result: submission.reply({
						formErrors: ['Invalid review submission'],
					}),
				} as const,
				{status: 400},
			)
	}
	return data({status: 'success', result: submission.value} as const, {
		status: 200,
	})
}
