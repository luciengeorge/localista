import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {parseWithZod} from '@conform-to/zod'
import {data} from 'react-router'
import {z} from 'zod'
import {Rsvp} from '~/prisma/client'
import type {Route} from './+types/not-going'

export const CheckInRequestSchema = z.object({
	guestId: z.string(),
	eventId: z.string(),
})

export async function action({request}: Route.ActionArgs) {
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: CheckInRequestSchema.transform(async (data, ctx) => {
			const guest = await prisma.guest.findFirst({
				where: {id: data.guestId},
				select: {
					contact: {select: {firstName: true, lastName: true}},
					eventCheckIns: {where: {eventId: data.eventId}},
				},
			})

			if (!guest) {
				ctx.addIssue({
					path: ['guestId'],
					message: 'Guest not found',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}

			return {...data, guest}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'error',
					description: `Error marking guest as not going`,
				}),
			},
		)
	}

	const {guestId, guest} = submission.value

	await prisma.guest.update({
		where: {
			id: guestId,
		},
		data: {
			rsvp: Rsvp.NO,
		},
	})

	return data(
		{
			status: 'success',
			result: submission,
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: `${guest.contact.firstName} ${guest.contact.lastName} marked as not going.`,
			}),
		},
	)
}
