import {
	EMAIL_PROVIDER_NAME,
	ProviderNameSchema,
} from '~/components/provider_connection_form.tsx'
import {authenticator, requireUser} from '~/utils/auth.server.ts'
import {getReferrerRoute} from '~/utils/misc'
import {getRedirectCookieHeader} from '~/utils/redirect-cookie.server.ts'

import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@remix-run/node'
import {generateAuthenticationLink} from '~/utils/email_engine.server'
import {redirectWithToast} from '~/utils/toast.server'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	return redirect('/')
})

export const action = defineAction(async ({request, params}) => {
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
})
