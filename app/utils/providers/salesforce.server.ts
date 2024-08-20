// import {SalesforceStrategy} from 'remix-auth-salesforce'
// import {type AuthProvider, type ProviderUser} from './provider.ts'

// export const CALLBACK_URL = '/auth/salesforce/callback'

// export class SalesforceProvider implements AuthProvider {
// 	getAuthStrategy() {
// 		return new SalesforceStrategy<ProviderUser>(
// 			{
// 				clientID: process.env.SALESFORCE_CLIENT_ID,
// 				clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
// 				callbackURL: CALLBACK_URL,
// 				scope: ['full', 'refresh_token'],
// 			},
// 			async ({profile, extraParams, accessToken, refreshToken}) => {
// 				const organizationId = profile.organization_id
// 				const id = profile.id
// 				const urls = profile._json?.urls

// 				if (!organizationId) {
// 					throw new Error('Organization ID not found')
// 				}

// 				if (!id) {
// 					throw new Error('ID not found')
// 				}

// 				if (!urls) {
// 					throw new Error('URLs not found')
// 				}

// 				return {
// 					accessToken,
// 					refreshToken,
// 					id,
// 					urls,
// 					tokenType: extraParams.token_type,
// 					instanceUrl: extraParams.instance_url,
// 					organization_id: organizationId,
// 					provider: profile.provider,
// 				}
// 			},
// 		)
// 	}
// }
