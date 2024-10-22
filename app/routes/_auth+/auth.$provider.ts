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
import {generateAuthenticationLink} from '~/utils/email_engine.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return redirect('/')
}

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const providerName = ProviderNameSchema.parse(params.provider)
	if (providerName === EMAIL_PROVIDER_NAME) {
		const authenticationLink = await generateAuthenticationLink()
		if (!authenticationLink.url) {
			throw await redirectWithToast('/settings', {
				title: 'Error',
				description: 'Failed to generate authentication link',
				status: 'error',
			})
		}
		throw redirect(authenticationLink.url)
	}

	try {
		return await authenticator.authenticate(providerName, request)
	} catch (error: unknown) {
		if (error instanceof Response) {
			const formData = await request.formData()
			const rawRedirectTo = formData.get('redirectTo')
			const redirectTo =
				typeof rawRedirectTo === 'string'
					? rawRedirectTo
					: getReferrerRoute(request)
			const redirectToCookie = getRedirectCookieHeader(redirectTo)
			if (redirectToCookie) {
				error.headers.append('set-cookie', redirectToCookie)
			}
		}
		throw error
	}
}
