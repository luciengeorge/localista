import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import pluralize from 'pluralize'
import {z} from 'zod'

import {requireUser} from '~/utils/auth/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export const WorkshopSessionGuestToggleSchema = z.object({
	guestId: z.string(),
	scan: z
		.string()
		.optional()
		.transform(v => v === 'true'),
	speedCheckin: z
		.enum(['true', 'false'])
		.transform(v => v === 'true')
		.optional(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const {id: sessionId} = params

	invariantResponse(sessionId, 'Session ID is required', {status: 400})

	const session = await prisma.workshopSession.findUnique({
		where: {
			id: sessionId,
			workshop: {event: {clientId}},
		},
		select: {
			workshop: {
				select: {
					id: true,
					type: true,
					event: {
						select: {
							id: true,
						},
					},
				},
			},
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	const submission = await parseWithZod(formData, {
		schema: WorkshopSessionGuestToggleSchema.transform(async (data, ctx) => {
			const guest = await prisma.guest.findUnique({
				where: {
					id: data.guestId,
					eventId: session.workshop.event.id,
				},
				select: {
					contact: {
						select: {
							firstName: true,
							lastName: true,
						},
					},
					eventCheckIns: {where: {eventId: session.workshop.event.id}},
				},
			})

			if (!guest) {
				ctx.addIssue({
					path: ['guestId'],
					code: z.ZodIssueCode.custom,
					message: 'No guest found',
				})
				return z.NEVER
			}

			return {...data, guest}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		const reply = submission.reply()
		return data(
			{status: 'error', result: reply},
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description:
						reply.error?.['guestId']?.[0] || 'Could not check-in guest',
				}),
			},
		)
	}

	const {guestId, guest, speedCheckin, scan} = submission.value

	const existingAttendance = await prisma.workshopSessionAttendance.findFirst({
		where: {
			guestId: guestId,
			sessionId: sessionId,
		},
	})

	try {
		if (existingAttendance) {
			if (scan) {
				return data(
					{
						status: 'success',
						result: `Guest already in session`,
					},
					{
						headers: await createToastHeaders({
							status: 'success',
							description: `${guest.contact.firstName} ${guest.contact.lastName} already in session`,
						}),
					},
				)
			} else {
				await prisma.workshopSessionAttendance.delete({
					where: {
						id: existingAttendance.id,
					},
				})
			}
		} else {
			await prisma.workshopSessionAttendance.create({
				data: {
					guestId: guestId,
					sessionId: sessionId,
				},
			})
			const existingCheckIn = guest.eventCheckIns.find(
				checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
			)
			if (!existingCheckIn) {
				await prisma.eventCheckIn.create({
					data: {
						guestId: guestId,
						eventId: session.workshop.event.id,
						checkedInAt: new Date(),
						checkedOutAt: null,
					},
				})
			}
		}
	} catch (err) {
		return data(
			{
				status: 'error',
				result: 'Error updating guest attendance',
			},
			{
				headers: await createToastHeaders({
					status: 'error',
					description: `Error updating guest attendance`,
				}),
			},
		)
	}

	const toast = {
		status: 'success',
		description: `${guest.contact.firstName} ${guest.contact.lastName} ${existingAttendance ? 'removed from' : 'added to'} session`,
	} as const

	if (speedCheckin) {
		return data({status: 'success', result: submission.value} as const, {
			headers: await createToastHeaders(toast),
		})
	}

	return await redirectWithToast(
		`/events/${session.workshop.event.id}/${pluralize(session.workshop.type).toLowerCase()}/${session.workshop.id}/sessions/${sessionId}/guests/${guestId}`,
		toast,
	)
}
