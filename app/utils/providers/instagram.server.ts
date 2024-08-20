import type {StrategyVerifyCallback} from 'remix-auth'
import type {
	OAuth2Profile,
	OAuth2StrategyOptions,
	OAuth2StrategyVerifyParams,
	TokenResponseBody,
} from 'remix-auth-oauth2'
import {OAuth2Strategy} from 'remix-auth-oauth2'

export type InstagramScope =
	| 'instagram_business_basic'
	| 'instagram_business_content_publish'
	| 'instagram_business_manage_comments'
	| 'instagram_business_manage_messages'

export const InstagramDefaultScopes = ['instagram_business_basic']

export const InstagramStrategyName = 'instagram'
export const InstagramStrategyScopeSeperator = ','

export interface InstagramStrategyOptions
	extends Omit<
		OAuth2StrategyOptions,
		'authorizationEndpoint' | 'tokenEndpoint' | 'tokenRevocationEndpoint'
	> {
	scope?: string | InstagramScope[]
}

export interface InstagramProfileInfo {
	provider: string
	id?: string
	user_id?: string
	username?: string
	name?: {
		familyName?: string
		givenName?: string
		middleName?: string
	}
	account_type?: 'Business' | 'Media_Creator'
	profile_picture_url?: string
	followers_count?: number
	follows_count?: number
	media_count?: number
}

export interface InstagramProfile extends OAuth2Profile, InstagramProfileInfo {
	_json?: InstagramProfileInfo
}

interface InstagramExtraParams extends Record<string, unknown> {
	access_token: string
	refresh_token: string
}

export class InstagramStrategy<User> extends OAuth2Strategy<
	User,
	InstagramProfile,
	InstagramExtraParams
> {
	name = InstagramStrategyName
	private scope: string
	private userInfoEndpoint: string

	constructor(
		options: InstagramStrategyOptions,
		verify: StrategyVerifyCallback<
			User,
			OAuth2StrategyVerifyParams<InstagramProfile, InstagramExtraParams>
		>,
	) {
		super(
			{
				authorizationEndpoint: 'https://www.instagram.com/oauth/authorize',
				tokenEndpoint: 'https://api.instagram.com/oauth/access_token',
				...options,
			},
			verify,
		)

		this.scope = this.getScope(options.scope).join(
			InstagramStrategyScopeSeperator,
		)
		this.userInfoEndpoint = 'https://graph.instagram.com/v20.0/me'
	}

	private getScope(scope: InstagramStrategyOptions['scope']) {
		if (!scope) {
			return InstagramDefaultScopes
		} else if (typeof scope === 'string') {
			return scope.split(InstagramStrategyScopeSeperator) as InstagramScope[]
		}

		return scope
	}

	protected authorizationParams(
		params: URLSearchParams,
		request?: Request,
	): URLSearchParams {
		params.set('response_type', 'code')
		if (this.scope) {
			params.set('scope', this.scope)
		}
		return params
	}

	protected async userProfile(
		tokens: TokenResponseBody & InstagramExtraParams,
	): Promise<InstagramProfile> {
		const url = new URL(this.userInfoEndpoint)
		const searchParams = url.searchParams
		searchParams.set('fields', 'user_id,username')
		searchParams.set('access_token', tokens.access_token)
		url.search = searchParams.toString()
		let response = await fetch(url, {
			headers: {Authorization: `Bearer ${tokens.access_token}`},
		})

		let data: InstagramProfile['_json'] = await response.json()

		let profile: InstagramProfile = {
			provider: InstagramStrategyName,
			displayName: data?.name?.givenName,
			id: data?.id,
			name: {
				familyName: data?.name?.familyName,
				givenName: data?.name?.givenName,
				middleName: data?.name?.middleName,
			},
			emails: data?.username ? [{value: data.username}] : [],
			photos: data?.profile_picture_url
				? [{value: data.profile_picture_url}]
				: [],
			_json: data,
		}

		return profile
	}
}
