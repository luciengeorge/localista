import {parseWithZod} from '@conform-to/zod'
import {data} from 'react-router'
import {z} from 'zod'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getReferrerRoute} from '~/utils/web-http/web'
import type {Route} from './+types/check-in'

export const CheckInRequestSchema = z.object({
	guestId: z.string(),
	eventId: z.string(),
	speedCheckin: z
		.enum(['true', 'false'])
		.transform(value => value === 'true')
		.optional(),
})

export async function action({request}: Route.ActionArgs) {
	const formData = await validatePostRequest(request)
	const referrer = getReferrerRoute(request)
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
					description: `Error checking in/out guest`,
				}),
			},
		)
	}

	const {eventId, guestId, guest, speedCheckin} = submission.value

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

	if (existingCheckIn) {
		await prisma.guestConversation.updateMany({
			where: {
				guestId: guestId,
			},
			data: {
				endedAt: new Date(),
			},
		})
	}

	const toast = {
		status: 'success',
		description: `${guest.contact.firstName} ${guest.contact.lastName} was checked ${existingCheckIn ? 'out' : 'in'}.`,
	} as const

	if (speedCheckin) {
		return data({status: 'success', result: submission.value} as const, {
			headers: await createToastHeaders(toast),
		})
	}
	if (referrer.includes('/sessions')) {
		return data({status: 'success', result: submission.value} as const, {
			headers: await createToastHeaders(toast),
		})
	}

	throw await redirectWithToast(
		`/events/${eventId}/guests/${guestId}/edit`,
		toast,
	)
}
