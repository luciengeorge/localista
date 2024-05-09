import {type SalesforceStrategy} from 'remix-auth-salesforce'

export type ProviderUser = {
	accessToken: string
	refreshToken: string | undefined
	idToken: string
	id: string
	organization_id: string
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
		tooling_soap: string
		tooling_rest: string
		profile: string
		custom_domain: string | undefined
	}
}

export interface AuthProvider {
	getAuthStrategy(): SalesforceStrategy<ProviderUser>
}
