import {SalesforceStrategy} from '../strategies/salesforce_strategy.ts'
import {type AuthProvider, type ProviderUser} from './provider.ts'

export class SalesforceProvider implements AuthProvider {
	getAuthStrategy() {
		return new SalesforceStrategy<ProviderUser>(
			{
				clientID: process.env.SALESFORCE_CLIENT_ID,
				clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
				callbackURL: '/auth/salesforce/callback',
			},
			async ({profile, extraParams, accessToken, refreshToken}) => {
				const organizationId = profile.organizationId

				return {
					accessToken,
					refreshToken,
					idToken: extraParams.id_token,
					id: profile.id,
					urls: profile.urls,
					tokenType: extraParams.token_type,
					instanceUrl: extraParams.instance_url,
					organizationId: organizationId,
				}
			},
		)
	}
}
