import {type Strategy} from 'remix-auth'

export type ProviderUser = {
	id: string
	accessToken: string
	refreshToken?: string
	idToken: string
	tokenType: string
	instanceUrl: string
}

export interface AuthProvider {
	getAuthStrategy(): Strategy<ProviderUser, any>
	resolveConnectionData(providerId: string): Promise<{
		displayName: string
		link?: string | null
	}>
}
