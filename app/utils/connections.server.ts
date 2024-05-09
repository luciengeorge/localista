import {createCookieSessionStorage} from '@remix-run/node'
import {type ProviderName} from '../components/provider_connection_form.tsx'
import {type AuthProvider} from './providers/provider.ts'
import {SalesforceProvider} from './providers/salesforce.server.ts'

export const connectionSessionStorage = createCookieSessionStorage({
	cookie: {
		name: 'en_connection',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		maxAge: 60 * 10, // 10 minutes
		secrets: process.env.SESSION_SECRET.split(','),
		secure: process.env.NODE_ENV === 'production',
	},
})
export const providers: Record<ProviderName, AuthProvider> = {
	salesforce: new SalesforceProvider(),
}

// export function resolveConnectionData(
// 	providerName: ProviderName,
// 	providerId: string,
// ) {
// 	return providers[providerName].resolveConnectionData(providerId)
// }
