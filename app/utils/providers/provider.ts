import {type SalesforceStrategy} from '../strategies/salesforce_strategy'

export type ProviderUser = {
	accessToken: string
	refreshToken: string | undefined
	idToken: string
	id: string
	organizationId: string
	tokenType: string
	instanceUrl: string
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
}

export interface AuthProvider {
	getAuthStrategy(): SalesforceStrategy<ProviderUser>
}
