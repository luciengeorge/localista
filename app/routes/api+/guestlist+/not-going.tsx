import {parseWithZod} from '@conform-to/zod'
import {Rsvp} from '@prisma/client'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export const CheckInRequestSchema = z.object({
	guestId: z.string(),
	eventId: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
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
			guestName: `${guest.contact.firstName} ${guest.contact.lastName}`,
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: `${guest.contact.firstName} ${guest.contact.lastName} marked as not going.`,
			}),
		},
	)
}
