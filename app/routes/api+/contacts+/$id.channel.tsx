import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Channel} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export const ChannelFormSchema = z.object({
	preferredCommunicationChannel: z.nativeEnum(Channel),
})

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)

	return redirect('/contacts')
}

export async function action({request, params}: ActionFunctionArgs) {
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
