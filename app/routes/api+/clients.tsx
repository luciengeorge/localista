import {parseWithZod} from '@conform-to/zod'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireAdmin} from '~/utils/auth.server'
import {ClientOverrideSchema} from '~/utils/auth_schemas'
import {CLIENT_STORAGE_KEY, clientStorage} from '~/utils/cookies/client.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getReferrerRoute} from '~/utils/misc'

export async function action({request}: ActionFunctionArgs) {
	const {user} = await requireAdmin(request)
	const formData = await validatePostRequest(request)
	const referrer = getReferrerRoute(request)

	const submission = await parseWithZod(formData, {
		schema: ClientOverrideSchema.transform(async (data, ctx) => {
			const existingClient = await prisma.client.findUnique({
				where: {id: data.id},
				select: {id: true, name: true},
			})
			if (!existingClient) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Client not found',
					path: [''],
				})
				return z.NEVER
			}

			return {
				...data,
				existingClient,
			}
		}),
		async: true,
	})

	console.log(submission)
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			},
			{status: submission.status === 'error' ? 400 : 200},
		)
	}
	const clientSession = await clientStorage.getSession(
		request.headers.get('cookie'),
	)

	const {existingClient} = submission.value
	if (existingClient.id === user.client.id) {
		clientSession.unset(CLIENT_STORAGE_KEY)
		return redirectWithToast(
			referrer,
			{
				title: 'Switched client',
				description: 'You are now switched to the default client',
				status: 'success',
			},
			{
				headers: {
					'Set-Cookie': await clientStorage.commitSession(clientSession),
				},
			},
		)
	}

	clientSession.set(CLIENT_STORAGE_KEY, existingClient.id)
	return redirectWithToast(
		referrer,
		{
			title: 'Switched client',
			description: `You are now switched to ${existingClient.name}`,
			status: 'success',
		},
		{
			headers: {
				'Set-Cookie': await clientStorage.commitSession(clientSession),
			},
		},
	)
}
