import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {getData} from '@/utils/web-http/response.server'
import {parseWithZod} from '@conform-to/zod'
import pluralize from 'pluralize'
import {data} from 'react-router'
import {z} from 'zod'
import {ReviewStatus, Rsvp} from '~/prisma/client'
import type {Route} from './+types/route'

export const BulkDeleteGuestsSchema = z.object({
	eventId: z.string(),
	ids: z.array(z.string()),
	intent: z.union([
		z.literal('Approve'),
		z.literal('Reject'),
		z.literal('Going'),
		z.literal('Not-Going'),
		z.literal('Remove'),
	]),
})

function getResponseMessageFromIntent(
	intent: z.infer<typeof BulkDeleteGuestsSchema>['intent'],
	count?: number,
) {
	switch (intent) {
		case 'Approve':
			return `${count ? `${count} ` : ''}${pluralize('guest', count)} approved for event`
		case 'Reject':
			return `${count ? `${count} ` : ''}${pluralize('guest', count)} rejected from event`
		case 'Going':
			return `${count ? `${count} ` : ''}${pluralize('guest', count)} marked as going`
		case 'Not-Going':
			return `${count ? `${count} ` : ''}${pluralize('guest', count)} marked as not going`
		case 'Remove':
			return `${count ? `${count} ` : ''}${pluralize('guest', count)} removed from event`
	}
}

function getUpdateDataFromIntent(
	intent: z.infer<typeof BulkDeleteGuestsSchema>['intent'],
	userId: string,
) {
	switch (intent) {
		case 'Approve':
			return {
				reviewStatus: ReviewStatus.APPROVED,
				reviewedAt: new Date(),
				reviewedById: userId,
			}
		case 'Reject':
			return {
				reviewStatus: ReviewStatus.REJECTED,
				reviewedAt: new Date(),
				reviewedById: userId,
			}
		case 'Going':
			return {
				rsvp: Rsvp.YES,
				rsvpManuallyUpdatedAt: new Date(),
			}
		case 'Not-Going':
			return {
				rsvp: Rsvp.NO,
				rsvpManuallyUpdatedAt: new Date(),
			}
		default:
			return {}
	}
}

export async function action({request}: Route.ActionArgs) {
	const {
		user: {id: userId},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: BulkDeleteGuestsSchema})
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					description: 'There was an error processing your request',
				}),
			},
		)
	}
	const {intent, ids} = submission.value
	if (intent === 'Remove') {
		await prisma.guest
			.deleteMany({
				where: {
					id: {
						in: ids,
					},
				},
			})
			.catch(async () => {
				return data(
					{
						status: 'error',
						message: 'Failed to delete guests',
					} as const,
					{
						status: 400,
						headers: await createToastHeaders({
							status: 'error',
							description: 'Failed to delete guests',
						}),
					},
				)
			})
	} else {
		await prisma.guest.updateMany({
			where: {
				id: {
					in: ids,
				},
			},
			data: getUpdateDataFromIntent(intent, userId),
		})
	}

	return await getData({
		status: 'success',
		toast: {
			description: getResponseMessageFromIntent(intent, ids.length),
		},
	})
}
