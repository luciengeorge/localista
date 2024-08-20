// import {invariantResponse} from '@epic-web/invariant'
import {type OAuth2Profile, type OAuth2Strategy} from 'remix-auth-oauth2'
// import {
// 	providerLabels,
// 	ProviderNameSchema,
// } from '~/components/provider_connection_form'
// import {destroyRedirectTo} from '~/routes/_auth+/auth.$provider.callback'
// import {authenticator} from '../auth.server'
// import {getRedirectCookieValue} from '../redirect-cookie.server'
// import {redirectWithToast} from '../toast.server'
// import {
// 	INSTAGRAM_REDIRECT_URI,
// 	INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
// 	InstagramStrategyName,
// } from './instagram.server'

export type ProviderUser = {
	id: string
	provider: string
	accessToken: string
	tokenType: string
	refreshToken?: string
	expiresIn?: number
}

export interface AuthProvider {
	getAuthStrategy(): OAuth2Strategy<
		ProviderUser,
		OAuth2Profile,
		Record<string, string | number | null>
	>
}

// async function handleInstagramCallback(
// 	request: Request,
// ): Promise<ProviderUser> {
// 	const url = new URL(request.url)
// 	const code = url.searchParams.get('code')
// 	invariantResponse(code, 'Authorization code is missing or invalid', {
// 		status: 400,
// 	})

// 	const shortLivedToken = await fetch(INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT, {
// 		method: 'POST',
// 		headers: {
// 			'Content-Type': 'application/x-www-form-urlencoded',
// 		},
// 		body: new URLSearchParams({
// 			client_id: process.env.INSTAGRAM_APP_ID,
// 			client_secret: process.env.INSTAGRAM_APP_SECRET,
// 			grant_type: 'authorization_code',
// 			redirect_uri: INSTAGRAM_REDIRECT_URI,
// 			code,
// 		}),
// 	})
// 	invariantResponse(shortLivedToken.ok, 'Failed to get short lived token', {
// 		status: 400,
// 	})
// 	// const shortLivedTokenJson = await shortLivedToken.json()
// 	return await authenticator.authenticate(InstagramStrategyName, request, {
// 		throwOnError: true,
// 	})
// }

// export async function handleCallback(
// 	request: Request,
// 	providerName: string,
// ): Promise<ProviderUser> {
// 	const redirectTo = getRedirectCookieValue(request)
// 	const parsedProviderName = ProviderNameSchema.parse(providerName)
// 	const label = providerLabels[parsedProviderName]
// 	switch (providerName) {
// 		case 'instagram': {
// 			return handleInstagramCallback(request)
// 		}
// 		default:
// 			return authenticator
// 				.authenticate(providerName, request, {throwOnError: true})
// 				.catch(async e => {
// 					console.error(e)
// 					const redirectToParam = redirectTo
// 						? new URLSearchParams({redirectTo}).toString()
// 						: ''
// 					throw await redirectWithToast(
// 						['/settings', redirectToParam].filter(Boolean).join('?'),
// 						{
// 							status: 'error',
// 							title: 'Auth Failed',
// 							description: `There was an error authenticating with ${label}`,
// 						},
// 						{
// 							headers: destroyRedirectTo,
// 						},
// 					)
// 				})
// 	}
// }
