import {parseWithZod} from '@conform-to/zod'
import {Channel, Rsvp} from '@prisma/client'
import {
	unstable_data as data,
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {z} from 'zod'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {redirectWithToast} from '~/utils/toast.server'

export const RsvpSchema = z.object({
	token: z.string().optional(),
	firstName: z.string(),
	lastName: z.string(),
	email: z.string().email(),
	intent: z.enum([Rsvp.YES, Rsvp.MAYBE, Rsvp.NO]),
	eventId: z.string(),
})

export const loader = defineLoader(async ({request}) => {
	throw new Response('Not found', {status: 404})
})

export const action = defineAction(async ({request}) => {
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: RsvpSchema.transform(async (data, ctx) => {
			const guest = data.token
				? await prisma.guest.findFirst({
						where: {
							OR: [
								{token: data.token, eventId: data.eventId},
								{contact: {email: data.email}, eventId: data.eventId},
							],
						},
						select: {id: true},
					})
				: null
			const event = await prisma.event.findUnique({
				where: {id: data.eventId},
				select: {id: true, clientId: true},
			})
			if (!event) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: "Event doesn't exist",
				})
				return z.NEVER
			}
			return {
				...data,
				guest,
				event,
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {guest, event, ...rest} = submission.value
	const eventPath = `/events/p/${event.id}`

	if (guest?.id) {
		await prisma.guest
			.update({
				where: {id: guest.id, eventId: event.id},
				data: {
					rsvp: rest.intent,
				},
			})
			.catch(async () => {
				throw await redirectWithToast(eventPath, {
					status: 'error',
					title: 'Something went wrong',
					description: "We couldn't save your RSVP",
				})
			})

		return await redirectWithToast(eventPath, {
			status: 'success',
			title: 'Thank you for your RSVP',
			description:
				rest.intent === Rsvp.YES
					? "We can't wait to see you at the event!"
					: Rsvp.MAYBE
						? 'We hope to see you at the event'
						: "We're sorry you can't make it to the event",
		})
	}

	await prisma.contact.create({
		data: {
			firstName: rest.firstName,
			lastName: rest.lastName,
			email: rest.email,
			clientId: event?.clientId,
			guests: {
				create: {
					eventId: event.id,
					rsvp: rest.intent,
					channel: Channel.EMAIL,
				},
			},
		},
	})

	return await redirectWithToast(eventPath, {
		status: 'success',
		title: 'Thank you for your RSVP',
		description:
			rest.intent === Rsvp.YES
				? "We can't wait to see you at the event!"
				: Rsvp.MAYBE
					? 'We hope to see you at the event'
					: "We're sorry you can't make it to the event",
	})
})
