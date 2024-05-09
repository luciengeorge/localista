// import {SalesforceStrategy} from '../strategies/salesforce_strategy.ts'
import {SalesforceStrategy} from 'remix-auth-salesforce'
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
				console.log(profile)
				const organizationId = profile.organization_id
				const id = profile.user_id

				if (!organizationId) {
					throw new Error('Organization ID not found')
				}

				if (!id) {
					throw new Error('ID not found')
				}

				return {
					accessToken,
					refreshToken,
					idToken: extraParams.id_token,
					id,
					urls: profile.urls,
					tokenType: extraParams.token_type,
					instanceUrl: extraParams.instance_url,
					organization_id: organizationId,
				}
			},
		)
	}
}
