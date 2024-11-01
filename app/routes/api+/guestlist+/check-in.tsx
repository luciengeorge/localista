import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export const CheckInRequestSchema = z.object({
	guestId: z.string(),
	eventId: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: CheckInRequestSchema.superRefine(async (data, ctx) => {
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
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data(
			{
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {eventId, guestId} = submission.value

	const guest = await prisma.guest.findFirst({
		where: {
			id: guestId,
			eventId: eventId,
		},
		select: {
			contact: {
				select: {
					firstName: true,
					lastName: true,
				},
			},
			eventCheckIns: {
				where: {
					eventId: eventId,
				},
			},
		},
	})
	invariantResponse(guest, 'Guest not found', {status: 404})

	const existingCheckIn = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
	)

	if (existingCheckIn) {
		const existingCheckInId = existingCheckIn.id
		await prisma.eventCheckIn.update({
			where: {
				id: existingCheckInId,
			},
			data: {
				checkedOutAt: new Date(),
			},
		})
	} else {
		await prisma.eventCheckIn.create({
			data: {
				guestId: guestId,
				eventId: eventId,
				checkedInAt: new Date(),
				checkedOutAt: null,
			},
		})
	}

	return await redirectWithToast(`/events/${eventId}/guestlist`, {
		status: 'success',
		description: `${guest.contact.firstName} ${guest.contact.lastName} checked ${existingCheckIn ? 'out' : 'in'}!`,
	})
}
