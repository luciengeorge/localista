import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {ClientOverrideSchema} from '~/utils/auth/auth-schemas'
import {requireAdmin} from '~/utils/auth/auth.server'
import {CLIENT_STORAGE_KEY, clientStorage} from '~/utils/cookies/client.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getReferrerRoute} from '~/utils/web-http/web'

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

	if (submission.status !== 'success') {
		return await redirectWithToast(referrer, {
			title: 'Failed to switch client',
			description: 'Please try again',
			status: 'error',
		})
	}
	const clientSession = await clientStorage.getSession(
		request.headers.get('cookie'),
	)

	const {existingClient} = submission.value
	if (existingClient.id === user.client.id) {
		clientSession.unset(CLIENT_STORAGE_KEY)
		return redirectWithToast(
			'/events',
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
		'/events',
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
