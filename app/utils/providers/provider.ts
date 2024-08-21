import {type OAuth2Profile, type OAuth2Strategy} from 'remix-auth-oauth2'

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

export interface Api {
	refreshAccessToken(): Promise<{
		access_token: string
		token_type: string
		expires_in: number
	}>
}
