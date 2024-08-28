import {
	GOOGLE_REDIRECT_URI,
	GoogleStrategy,
	GoogleStrategyDefaultName,
} from '../strategies/google.server'
import {type AuthProvider, type ProviderUser} from './provider'

export class GoogleProvider implements AuthProvider {
	getAuthStrategy(): GoogleStrategy<ProviderUser> {
		return new GoogleStrategy(
			{
				clientId: process.env.GOOGLE_CLIENT_ID,
				clientSecret: process.env.GOOGLE_CLIENT_SECRET,
				redirectURI: GOOGLE_REDIRECT_URI,
				scope: [
					'openid',
					'https://www.googleapis.com/auth/userinfo.profile',
					'https://www.googleapis.com/auth/userinfo.email',
					'https://mail.google.com/',
					'https://www.googleapis.com/auth/gmail.compose',
					'https://www.googleapis.com/auth/gmail.modify',
				],
				includeGrantedScopes: true,
				accessType: 'offline',
			},
			async ({profile, tokens}) => {
				return {
					accessToken: tokens.access_token,
					id: profile.id,
					provider: GoogleStrategyDefaultName,
					tokenType: tokens.token_type,
					revokeToken: tokens.refresh_token,
					expiresIn: tokens.expires_in,
				}
			},
		)
	}
}
