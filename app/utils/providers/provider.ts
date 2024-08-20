import {type User} from '@prisma/client'
import {type OAuth2Strategy} from 'remix-auth-oauth2'

export type ProviderUser = {
	id: string
	provider: string
}

export interface AuthProvider {
	getAuthStrategy(): OAuth2Strategy<User, ProviderUser>
}
