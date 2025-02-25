import {
	EMAIL_PROVIDER_NAME,
	ProviderNameSchema,
} from '~/components/provider_connection_form.tsx'
import {authenticator, requireUser} from '~/utils/auth.server.ts'
import {getRedirectCookieHeader} from '~/utils/cookies/redirect-cookie.server.ts'
import {getReferrerRoute} from '~/utils/misc'

import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {
	generateAuthenticationLink,
	isAccountValid,
} from '~/utils/email_engine/helpers.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return redirect('/')
}

export async function action({request, params}: ActionFunctionArgs) {
	const {user} = await requireUser(request)
	const providerName = ProviderNameSchema.parse(params.provider)
	const formData = await request.formData()
	const rawRedirectTo = formData.get('redirectTo')
	const redirectTo =
		typeof rawRedirectTo === 'string'
			? rawRedirectTo
			: getReferrerRoute(request)
	const redirectToCookie = getRedirectCookieHeader(redirectTo)

	if (providerName === EMAIL_PROVIDER_NAME) {
		const emailAccount = await prisma.emailAccount.findUnique({
			where: {
				userId: user.id,
			},
			select: {
				accountId: true,
			},
		})
		const isValidEmailAccount = await isAccountValid(emailAccount?.accountId)
		const authenticationLink =
			emailAccount?.accountId && !isValidEmailAccount
				? await generateAuthenticationLink({accountId: emailAccount.accountId})
				: await generateAuthenticationLink()
		if (!authenticationLink.url) {
			throw await redirectWithToast('/settings/integrations', {
				title: 'Error',
				description: 'Failed to generate authentication link',
				status: 'error',
			})
		}
		const headers = new Headers()
		if (redirectToCookie) {
			headers.append('set-cookie', redirectToCookie)
		}
		throw redirect(authenticationLink.url, {
			headers,
		})
	}

	try {
		return await authenticator.authenticate(providerName, request)
	} catch (error: unknown) {
		if (error instanceof Response) {
			if (redirectToCookie) {
				error.headers.append('set-cookie', redirectToCookie)
			}
		}
		throw error
	}
}
