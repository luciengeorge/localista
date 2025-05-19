import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {parseWithZod} from '@conform-to/zod'
import {data} from 'react-router'
import {z} from 'zod'
import type {Route} from './+types/route'

const ConversationCreateSchema = z.object({
	eventId: z.string(),
	guestId: z.string(),
})

export async function action({request}: Route.ActionArgs) {
	const {
		user: {id: userId, client},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: ConversationCreateSchema.transform(async (data, ctx) => {
			const event = await prisma.event.findFirst({
				where: {id: data.eventId, clientId: client.id},
				select: {id: true},
			})

			const guest = await prisma.guest.findFirst({
				where: {id: data.guestId},
				select: {
					contact: {
						select: {
							firstName: true,
							lastName: true,
						},
					},
				},
			})

			const highestGuestConversationNumber =
				(
					await prisma.guestConversation.findFirst({
						where: {guestId: data.guestId},
						orderBy: {number: 'desc'},
					})
				)?.number ?? 0

			if (!event) {
				ctx.addIssue({
					path: ['eventId'],
					message: 'Event not found',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}

			if (!guest) {
				ctx.addIssue({
					path: ['guestId'],
					message: 'Event not found',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}

			return {...data, guest, highestGuestConversationNumber}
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
					description: `Error creating guest conversation`,
				}),
			},
		)
	}

	const {guestId, guest, highestGuestConversationNumber} = submission.value

	await prisma.guestConversation.create({
		data: {
			number: highestGuestConversationNumber + 1,
			guestId,
			userId,
		},
	})

	return data(
		{
			status: 'success',
			result: submission.value,
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: `Conversation with ${guest.contact.firstName} ${guest.contact.lastName} created!`,
			}),
		},
	)
}
