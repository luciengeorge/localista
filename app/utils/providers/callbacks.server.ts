import {invariantResponse} from '@epic-web/invariant'
import {destroyRedirectTo} from '~/routes/_auth+/auth.$provider.callback'
import {
	INSTAGRAM_LONG_LIVED_TOKEN_ENDPOINT,
	INSTAGRAM_REDIRECT_URI,
	INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
	INSTAGRAM_USER_INFO_ENDPOINT,
} from '~/utils/instagram/api.server'
import {authenticator} from '../auth.server'
import {type providers} from '../connections.server'
import {getRedirectCookieValue} from '../redirect-cookie.server'
import {InstagramStrategyName} from '../strategies/instagram.server'
import {redirectWithToast} from '../toast.server'
import {
	LongLivedAccessTokenSchema,
	ShortLivedResponseSchema,
	UserProfileSchema,
} from './instagram.server'
import {type ProviderUser} from './provider'

export async function handleCallbacks(
	request: Request,
	providerName: keyof typeof providers,
	label: string,
) {
	const redirectTo = getRedirectCookieValue(request)

	switch (providerName) {
		case 'instagram': {
			return handleInstagramCallback(request)
		}
		default: {
			return authenticator
				.authenticate(providerName, request, {throwOnError: true})
				.catch(async () => {
					const redirectToParam = redirectTo
						? new URLSearchParams({redirectTo}).toString()
						: ''
					throw await redirectWithToast(
						['/settings', redirectToParam].filter(Boolean).join('?'),
						{
							status: 'error',
							title: 'Auth Failed',
							description: `There was an error authenticating with ${label}`,
						},
						{
							headers: destroyRedirectTo,
						},
					)
				})
		}
	}
}

export async function handleInstagramCallback(
	request: Request,
): Promise<ProviderUser> {
	const url = new URL(request.url)
	const code = url.searchParams.get('code')
	invariantResponse(code, 'Missing or invalid code', {status: 400})

	const shortLivedTokenResponse = await fetch(
		INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: new URLSearchParams({
				client_id: process.env.INSTAGRAM_APP_ID,
				client_secret: process.env.INSTAGRAM_APP_SECRET,
				grant_type: 'authorization_code',
				redirect_uri: INSTAGRAM_REDIRECT_URI,
				code,
			}),
		},
	)
	invariantResponse(shortLivedTokenResponse.ok, 'Failed to get token', {
		status: 400,
	})

	const shortLivedToken = await shortLivedTokenResponse.json()
	const parsedShortLivedToken =
		ShortLivedResponseSchema.safeParse(shortLivedToken)
	invariantResponse(parsedShortLivedToken.success, 'Missing or invalid token', {
		status: 400,
	})
	const accessToken = parsedShortLivedToken.data.access_token

	const params = new URLSearchParams({
		access_token: accessToken,
		grant_type: 'ig_exchange_token',
		client_secret: process.env.INSTAGRAM_APP_SECRET,
	})
	const longLivedTokenUrl = [INSTAGRAM_LONG_LIVED_TOKEN_ENDPOINT, params].join(
		'?',
	)
	const longLivedTokenResponse = await fetch(longLivedTokenUrl)
	invariantResponse(longLivedTokenResponse.ok, 'Failed to get token', {
		status: 400,
	})

	const longLivedToken = await longLivedTokenResponse.json()
	const parsedLongLivedToken =
		LongLivedAccessTokenSchema.safeParse(longLivedToken)
	invariantResponse(parsedLongLivedToken.success, 'Missing or invalid token', {
		status: 400,
	})

	const userInfoParams = new URLSearchParams({
		fields: ['user_id'].join(','),
		access_token: parsedLongLivedToken.data.access_token,
	})
	const userInfoEndpoint = [INSTAGRAM_USER_INFO_ENDPOINT, userInfoParams].join(
		'?',
	)
	const userProfileResponse = await fetch(userInfoEndpoint)
	invariantResponse(userProfileResponse.ok, 'Failed to get user profile', {
		status: 400,
	})
	const userProfile = await userProfileResponse.json()
	const parsedUserProfile = UserProfileSchema.safeParse(userProfile)
	invariantResponse(
		parsedUserProfile.success,
		'Missing or invalid user profile',
		{
			status: 400,
		},
	)

	return {
		id: parsedUserProfile.data.user_id,
		provider: InstagramStrategyName,
		accessToken: parsedLongLivedToken.data.access_token,
		tokenType: parsedLongLivedToken.data.token_type,
		expiresIn: parsedLongLivedToken.data.expires_in,
	}
}
