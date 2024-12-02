import {google} from 'googleapis'
import {type StrategyVerifyCallback} from 'remix-auth'
import {
	type OAuth2Profile,
	OAuth2Strategy,
	type OAuth2StrategyVerifyParams,
} from 'remix-auth-oauth2'
import {EMAIL_PROVIDER_NAME} from '~/components/provider_connection_form'
import {PROD_DOMAIN} from '~/root'

export const GOOGLE_REDIRECT_URI =
	process.env.NODE_ENV === 'production'
		? `${PROD_DOMAIN}/auth/google/callback`
		: 'https://localista.ngrok.app/auth/google/callback'

/**
 * @see https://developers.google.com/identity/protocols/oauth2/scopes
 */
export type GoogleScope = string

export type GoogleStrategyOptions = {
	clientId: string
	clientSecret: string
	redirectURI: string
	/**
	 * @default "openid profile email"
	 */
	scope?: GoogleScope[] | string
	accessType?: 'online' | 'offline'
	includeGrantedScopes?: boolean
	prompt?: 'none' | 'consent' | 'select_account'
	hd?: string
	loginHint?: string
}

export type GoogleProfile = {
	id: string
	displayName: string
	name: {
		familyName: string
		givenName: string
	}
	emails: [{value: string}]
	photos: [{value: string}]
	_json: {
		sub: string
		name: string
		given_name: string
		family_name: string
		picture: string
		locale: string
		email: string
		email_verified: boolean
		hd: string
	}
} & OAuth2Profile

export type GoogleExtraParams = {
	expires_in: number
	token_type: 'Bearer'
	scope: string
	id_token: string
} & Record<string, string | number>

export const GoogleStrategyScopeSeperator = ' '
export const GoogleStrategyDefaultScopes = [
	'openid',
	'https://www.googleapis.com/auth/userinfo.profile',
	'https://www.googleapis.com/auth/userinfo.email',
].join(GoogleStrategyScopeSeperator)

function parseScope(scope: GoogleStrategyOptions['scope']) {
	if (!scope) {
		return GoogleStrategyDefaultScopes
	} else if (Array.isArray(scope)) {
		return scope.join(GoogleStrategyScopeSeperator)
	}

	return scope
}

export class GoogleStrategy<User> extends OAuth2Strategy<
	User,
	GoogleProfile,
	GoogleExtraParams
> {
	public name = EMAIL_PROVIDER_NAME
	private readonly userInfoURL = 'https://www.googleapis.com/oauth2/v3/userinfo'

	constructor(
		{
			clientId,
			clientSecret,
			redirectURI,
			scope,
			accessType,
			includeGrantedScopes,
			prompt,
			hd,
			loginHint,
		}: GoogleStrategyOptions,
		verify: StrategyVerifyCallback<
			User,
			OAuth2StrategyVerifyParams<GoogleProfile, GoogleExtraParams>
		>,
	) {
		const oauth2Client = new google.auth.OAuth2(
			process.env.GOOGLE_CLIENT_ID,
			process.env.GOOGLE_CLIENT_SECRET,
			GOOGLE_REDIRECT_URI,
		)
		const authorizationEndpoint = oauth2Client.generateAuthUrl({
			access_type: accessType,
			scope: parseScope(scope),
			response_type: 'code',
			prompt,
			hd,
			login_hint: loginHint,
			include_granted_scopes: includeGrantedScopes,
			redirect_uri: GOOGLE_REDIRECT_URI,
		})

		super(
			{
				clientId,
				clientSecret,
				redirectURI,
				authorizationEndpoint,
				tokenEndpoint: 'https://oauth2.googleapis.com/token',
			},
			verify,
		)
	}

	protected override async userProfile(tokens: {
		access_token: string
		token_type: 'Bearer'
		scope: string
		expires_in: number
		id_token: string
	}): Promise<GoogleProfile> {
		const response = await fetch(this.userInfoURL, {
			headers: {
				Authorization: `Bearer ${tokens.access_token}`,
			},
		})
		const raw: GoogleProfile['_json'] = await response.json()
		const profile: GoogleProfile = {
			provider: 'google',
			id: raw.sub,
			displayName: raw.name,
			name: {
				familyName: raw.family_name,
				givenName: raw.given_name,
			},
			emails: [{value: raw.email}],
			photos: [{value: raw.picture}],
			_json: raw,
		}
		return profile
	}
}
