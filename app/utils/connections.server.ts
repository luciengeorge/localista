import {createCookieSessionStorage} from '@remix-run/node'
import {type ProviderName} from '../components/provider_connection_form.tsx'
import {GoogleProvider} from './providers/google.server.ts'
import {InstagramProvider} from './providers/instagram.server.ts'
import {type AuthProvider} from './providers/provider.ts'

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
	instagram: new InstagramProvider(),
	google: new GoogleProvider(),
}
