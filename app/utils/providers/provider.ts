import {type OAuth2Strategy} from 'remix-auth-oauth2'

export type ProviderUser = {
	id: string
	provider: string
	accessToken: string
	tokenType: string
	refreshToken?: string
	expiresIn?: number
}

export interface AuthProvider {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	getAuthStrategy(): OAuth2Strategy<ProviderUser, any, any>
}

export interface Api {
	refreshAccessToken(): Promise<{
		access_token: string
		token_type: string
		expires_in: number
	}>
}
