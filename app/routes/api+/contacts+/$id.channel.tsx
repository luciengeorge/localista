import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data, redirect} from 'react-router'
import {z} from 'zod'
import {Channel} from '~/prisma/client'
import type {Route} from './+types/$id.channel'

export const ChannelFormSchema = z.object({
	preferredCommunicationChannel: z.nativeEnum(Channel),
})

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)

	return redirect('/contacts')
}

export async function action({request, params}: Route.ActionArgs) {
	const {client} = await requireUser(request)

	const id = params.id
	invariantResponse(id, 'Contact ID is required', {status: 400})

	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {
		schema: ChannelFormSchema,
	})
	if (submission.status !== 'success') {
		return data(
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

	return data({status: 'success', result: submission.value} as const, {
		status: 200,
	})
}
