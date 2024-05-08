import {type StrategyVerifyCallback} from 'remix-auth'
import {
	OAuth2Strategy,
	type OAuth2Profile,
	type OAuth2StrategyVerifyParams,
} from 'remix-auth-oauth2'

export interface SalesforceStrategyOptions {
	clientID: string
	clientSecret: string
	callbackURL: string
	scope?: string
}

export interface SalesforceExtraParams extends Record<string, string> {
	signature: string
	scope: string
	instance_url: string
	id: string
	token_type: string
	issued_at: string
}

interface SalesforceUserData {
	sub: string
	user_id: string
	organization_id: string
	preferred_username: string
	nickname: string
	name: string
	email: string
	email_verified: boolean
	given_name: string
	family_name: string
	zoneinfo: string
	photos: {
		picture: string
		thumbnail: string
	}
	profile: string
	picture: string
	address: {country: string}
	is_salesforce_integration_user: boolean
	urls: {
		enterprise: string
		metadata: string
		partner: string
		rest: string
		sobjects: string
		search: string
		query: string
		recent: string
		tooling_soap: string
		tooling_rest: string
		profile: string
		custom_domain: string | undefined
	}
	active: boolean
	user_type: string
	language: string
	locale: string
	utcOffset: number
	updated_at: string
}

export interface SalesforceProfile extends OAuth2Profile {
	provider: 'salesforce'
	sub: string
	id: string
	organizationId: string
	preferredUsername: string
	emailVerified: boolean
	zoneinfo: string
	profile: string
	picture: string
	address: {country: string}
	isSalesforceIntegrationUser: boolean
	urls: {
		enterprise: string
		metadata: string
		partner: string
		rest: string
		sobjects: string
		search: string
		query: string
		recent: string
		toolingSoap: string
		toolingRest: string
		profile: string
		customDomain: string | undefined
	}
	active: boolean
	userType: string
	language: string
	locale: string
	utcOffset: number
	updatedAt: string
}

export class SalesforceStrategy<User> extends OAuth2Strategy<
	User,
	SalesforceProfile,
	SalesforceExtraParams
> {
	name = 'salesforce'

	constructor(
		options: SalesforceStrategyOptions,
		verify: StrategyVerifyCallback<
			User,
			OAuth2StrategyVerifyParams<SalesforceProfile, SalesforceExtraParams>
		>,
	) {
		super(
			{
				authorizationURL:
					'https://login.salesforce.com/services/oauth2/authorize',
				tokenURL: 'https://login.salesforce.com/services/oauth2/token',
				clientID: options.clientID,
				clientSecret: options.clientSecret,
				callbackURL: options.callbackURL,
			},
			verify,
		)
	}

	protected authorizationParams() {
		const urlSearchParams: Record<string, string> = {}
		if (this.scope) {
			urlSearchParams.scope = this.scope
		}

		return new URLSearchParams(urlSearchParams)
	}
	protected async userProfile(
		accessToken: string,
		params: SalesforceExtraParams,
	): Promise<SalesforceProfile> {
		console.log({params})
		const response = await fetch(
			`${params.instance_url}/services/oauth2/userinfo`,
			{
				headers: {Authorization: `Bearer ${accessToken}`},
			},
		)
		const data: SalesforceUserData = await response.json()
		const profile: SalesforceProfile = {
			provider: 'salesforce',
			sub: data.sub,
			id: data.user_id,
			organizationId: data.organization_id,
			preferredUsername: data.preferred_username,
			displayName: data.nickname,
			emailVerified: data.email_verified,
			zoneinfo: data.zoneinfo,
			profile: data.profile,
			picture: data.picture,
			address: data.address,
			isSalesforceIntegrationUser: data.is_salesforce_integration_user,
			urls: {
				enterprise: data.urls.enterprise,
				metadata: data.urls.metadata,
				partner: data.urls.partner,
				rest: data.urls.rest,
				sobjects: data.urls.sobjects,
				search: data.urls.search,
				query: data.urls.query,
				recent: data.urls.recent,
				toolingSoap: data.urls.tooling_soap,
				toolingRest: data.urls.tooling_rest,
				profile: data.urls.profile,
				customDomain: data.urls.custom_domain,
			},
			active: data.active,
			userType: data.user_type,
			language: data.language,
			locale: data.locale,
			utcOffset: data.utcOffset,
			updatedAt: data.updated_at,
			name: {
				familyName: data.family_name,
				givenName: data.given_name,
			},
			emails: [{value: data.email}],
			photos: [{value: data.photos.thumbnail}],
		}

		return profile
	}
}
