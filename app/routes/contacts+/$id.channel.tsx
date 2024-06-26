import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Channel} from '@prisma/client'
import {
	json,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'

export const ChannelFormSchema = z.object({
	preferredCommunicationChannel: z.nativeEnum(Channel),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireClient(request)
	await requireUser(request)

	return redirect('/contacts')
}

export async function action({request, params}: ActionFunctionArgs) {
	const client = await requireClient(request)
	await requireUser(request)

	const id = params.id
	invariantResponse(id, 'Contact ID is required', {status: 400})

	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: ChannelFormSchema,
	})

	if (submission.status !== 'success') {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{status: submission.status === 'error' ? 400 : 200},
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
}
