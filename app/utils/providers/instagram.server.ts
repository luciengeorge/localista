import {type StrategyVerifyCallback} from 'remix-auth'
import {
	type OAuth2Profile,
	OAuth2Strategy,
	type OAuth2StrategyOptions,
	type OAuth2StrategyVerifyParams,
} from 'remix-auth-oauth2'
import {z} from 'zod'
import {type AuthProvider, type ProviderUser} from './provider'

export const ShortLivedResponseSchema = z
	.object({
		access_token: z.string(),
	})
	.passthrough()

export const LongLivedAccessTokenSchema = z.object({
	access_token: z.string(),
	token_type: z.string(),
	expires_in: z.number(),
})

export const UserProfileSchema = z.object({
	user_id: z.string(),
})

export const INSTAGRAM_REDIRECT_URI =
	'https://localista.ngrok.app/auth/instagram/callback'
export const INSTAGRAM_AUTHORIZATION_ENDPOINT =
	'https://www.instagram.com/oauth/authorize'
export const INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT =
	'https://api.instagram.com/oauth/access_token'
export const INSTAGRAM_LONG_LIVED_TOKEN_ENDPOINT =
	'https://graph.instagram.com/access_token'
export const INSTAGRAM_REFRESH_TOKEN_ENDPOINT =
	'https://graph.instagram.com/refresh_access_token'
export const INSTAGRAM_USER_INFO_ENDPOINT =
	'https://graph.instagram.com/v20.0/me'

export class InstagramProvider implements AuthProvider {
	getAuthStrategy() {
		return new InstagramStrategy<ProviderUser>(
			{
				clientId: process.env.INSTAGRAM_APP_ID,
				clientSecret: process.env.INSTAGRAM_APP_SECRET,
				authorizationEndpoint: INSTAGRAM_AUTHORIZATION_ENDPOINT,
				tokenEndpoint: INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
				redirectURI: INSTAGRAM_REDIRECT_URI,
				scopes: ['business_basic'],
			},
			async params => {
				return {
					id: params.profile.id || '',
					provider: 'instagram',
					accessToken: params.tokens.access_token,
					tokenType: params.tokens.token_type,
					refreshToken: params.tokens.refresh_token,
					expiresIn: params.tokens.expires_in,
				}
			},
		)
		// return new OAuth2Strategy<
		// 	ProviderUser,
		// 	InstagramProfile,
		// 	InstagramExtraParams
		// >(
		// 	{
		// 		clientId: process.env.INSTAGRAM_APP_ID,
		// 		clientSecret: process.env.INSTAGRAM_APP_SECRET,
		// 		authorizationEndpoint: INSTAGRAM_AUTHORIZATION_ENDPOINT,
		// 		tokenEndpoint: INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
		// 		redirectURI: INSTAGRAM_REDIRECT_URI,
		// 		scopes: ['business_basic'],
		// 	},
		// 	async params => {
		// 		console.log(params)
		// 		return {
		// 			id: params.profile.id || '',
		// 			provider: 'instagram',
		// 		}
		// 	},
		// )
	}
}

export const InstagramStrategyName = 'instagram'
export const InstagramStrategyDefaultScope = 'business_basic'
export const InstagramStrategyScopeSeparator = ','

export type InstagramScope =
	| 'business_basic'
	| 'business_content_publish'
	| 'business_manage_comments'
	| 'business_manage_messages'

export type InstagramFields =
	| 'id'
	| 'username'
	| 'user_id'
	| 'name'
	| 'account_type'
	| 'profile_picture_url'
	| 'media_count'
	| 'followers_count'
	| 'follows_count'

export interface InstagramStrategyOptions
	extends Omit<OAuth2StrategyOptions, 'scopes'> {
	scopes?: InstagramScope[]
}

export interface InstagramProfile extends OAuth2Profile {}
export interface InstagramExtraParams
	extends Record<string, string | number | null> {}

export class InstagramStrategy<User> extends OAuth2Strategy<
	User,
	InstagramProfile,
	InstagramExtraParams
> {
	override name = InstagramStrategyName
	// private tokenEndpoint: string | URL
	// private redirectURI: string | URL
	// private clientId: string
	// private clientSecret: string

	constructor(
		{
			scopes = [InstagramStrategyDefaultScope],
			authorizationEndpoint = INSTAGRAM_AUTHORIZATION_ENDPOINT,
			redirectURI = INSTAGRAM_REDIRECT_URI,
			tokenEndpoint = INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
			...options
		}: InstagramStrategyOptions,
		verify: StrategyVerifyCallback<
			User,
			OAuth2StrategyVerifyParams<InstagramProfile, InstagramExtraParams>
		>,
	) {
		super(
			{
				...options,
				authorizationEndpoint,
				redirectURI,
				tokenEndpoint,
				scopes,
			},
			verify,
		)

		// this.tokenEndpoint = tokenEndpoint
		// this.clientId = options.clientId
		// this.clientSecret = options.clientSecret
		// this.redirectURI = redirectURI
	}

	protected override authorizationParams(
		params: URLSearchParams,
		request: Request,
	): URLSearchParams {
		const searchParams = new URLSearchParams(params)
		searchParams.set('token_type', 'bearer')
		return searchParams
	}

	protected override async userProfile(params: any): Promise<InstagramProfile> {
		console.log(params)

		return {
			provider: InstagramStrategyName,
		}
	}
}
