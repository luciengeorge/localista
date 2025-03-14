import {type StrategyVerifyCallback} from 'remix-auth'
import {
	type OAuth2Profile,
	OAuth2Strategy,
	type OAuth2StrategyOptions,
	type OAuth2StrategyVerifyParams,
} from 'remix-auth-oauth2'
import {type z} from 'zod'
import {INSTAGRAM_PROVIDER_NAME} from '~/components/provider_connection_form'
import {
	INSTAGRAM_AUTHORIZATION_ENDPOINT,
	INSTAGRAM_REDIRECT_URI,
	INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
} from '../../instagram/api.server'
import {type InstagramUserSchema} from '../../providers/instagram.server'

export const InstagramStrategyDefaultScope = 'business_basic'
export const InstagramStrategyScopeSeparator = ','

export type InstagramScope =
	| 'business_basic'
	| 'business_content_publish'
	| 'business_manage_comments'
	| 'business_manage_messages'

export type InstagramFields = keyof z.infer<typeof InstagramUserSchema>

export interface InstagramStrategyOptions
	extends Omit<OAuth2StrategyOptions, 'scopes'> {
	scopes?: InstagramScope[] | string
}

export interface InstagramProfile extends OAuth2Profile {}
export interface InstagramExtraParams
	extends Record<string, string | number | null> {}

export class InstagramStrategy<User> extends OAuth2Strategy<
	User,
	InstagramProfile,
	InstagramExtraParams
> {
	override name = INSTAGRAM_PROVIDER_NAME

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
				scopes: scopes as string[],
			},
			verify,
		)
	}

	protected override authorizationParams(
		params: URLSearchParams,
		_request: Request,
	): URLSearchParams {
		const searchParams = new URLSearchParams(params)
		return searchParams
	}

	protected override async userProfile(params: any): Promise<InstagramProfile> {
		return {
			provider: INSTAGRAM_PROVIDER_NAME,
		}
	}
}
