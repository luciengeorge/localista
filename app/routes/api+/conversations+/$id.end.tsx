import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

const ConversationCreateSchema = z.object({
	guestConversationId: z.string(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const {
		user: {id: userId},
	} = await requireUser(request)
	await validatePostRequest(request)

	const formData = new FormData()
	const guestConversationId = params.id
	invariantResponse(guestConversationId, 'conversation id is required', {
		status: 400,
	})
	formData.set('guestConversationId', guestConversationId)

	const submission = await parseWithZod(formData, {
		schema: ConversationCreateSchema.transform(async (data, ctx) => {
			const guestConversation = await prisma.guestConversation.findFirst({
				where: {id: data.guestConversationId, userId},
				select: {
					id: true,
					guest: {
						select: {
							contact: {
								select: {
									firstName: true,
									lastName: true,
								},
							},
						},
					},
				},
			})

			if (!guestConversation) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					path: ['guestConversationId'],
					message: 'Guest conversation not found',
				})
				return z.NEVER
			}

			const guestContact = guestConversation.guest.contact

			return {...data, guestContact}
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

	const {guestContact} = submission.value

	await prisma.guestConversation.update({
		where: {
			id: guestConversationId,
		},
		data: {
			endedAt: new Date(),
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
				description: `Conversation with ${guestContact.firstName} ${guestContact.lastName} ended!`,
			}),
		},
	)
}
