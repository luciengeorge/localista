import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Channel} from '@prisma/client'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	json,
	redirect,
} from '@vercel/remix'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders} from '~/utils/toast.server'

export const ChannelFormSchema = z.object({
	preferredCommunicationChannel: z.nativeEnum(Channel),
})

export const loader = serverOnly$(
	defineLoader(async ({request}) => {
		await requireUser(request)

		return redirect('/contacts')
	}),
)

export const action = serverOnly$(
	defineAction(async ({request, params}) => {
		const {client} = await requireUser(request)

		const id = params.id
		invariantResponse(id, 'Contact ID is required', {status: 400})

		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {
			schema: ChannelFormSchema,
		})
		if (submission.status !== 'success') {
			return json(
				{
					status: 'error',
					result: submission.reply(),
				} as const,
				{
					status: submission.status === 'error' ? 400 : 200,
					headers: await createToastHeaders({
						status: 'error',
						title: 'Error',
						description: 'There was an error updating the contact',
					}),
				},
			)
		}

		const {preferredCommunicationChannel} = submission.value
		await prisma.contact.update({
			where: {id, clientId: client.id},
			data: {
				preferredCommunicationChannel,
			},
		})

		return json({status: 'success', result: submission.value} as const, {
			status: 200,
		})
	}),
)
