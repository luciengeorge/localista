import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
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
		return {
			status: 'error',
			result: submission.reply(),
		} as const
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

	if (!guest) return {status: 'error', result: submission.reply()} as const

	const existingCheckIn = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
	)

	await prisma.eventCheckIn.upsert({
		where: {id: existingCheckIn?.id ?? 'id'},
		update: {
			checkedOutAt: new Date(),
		},
		create: {
			guestId: guestId,
			eventId: eventId,
			checkedInAt: new Date(),
			checkedOutAt: null,
		},
	})

	return {
		status: 'success',
		result: submission,
		guestName: `${guest.contact.firstName} ${guest.contact.lastName}`,
	} as const
}
