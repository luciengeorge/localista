import {createCookieSessionStorage} from 'react-router'
import {requireAnonymous} from '../auth/auth.server.ts'
import {redirectWithToast} from './toast.server.ts'

export const ONBOARDING_EMAIL_SESSION_KEY = 'onboardingEmail'
export const ONBOARDING_CLIENT_ID_SESSION_KEY = 'onboardingClientId'
export const ONBOARDING_VERIFICATION_ID_SESSION_KEY = 'onboardingVerificationId'
export const ONBOARDING_PHONE_SESSION_KEY = 'onboardingPhone'

export const verifySessionStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_verify',
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		secrets: [process.env.VERIFY_SECRET],
	},
})

export async function requireOnboardingEmail(request: Request) {
	await requireAnonymous(request)
	const verifySession = await verifySessionStorage.getSession(
		request.headers.get('Cookie'),
	)
	const onboardingEmail = verifySession.get(ONBOARDING_EMAIL_SESSION_KEY)
	if (typeof onboardingEmail !== 'string' || !onboardingEmail) {
		throw await redirectWithToast('/signup', {
			description: 'Please signup to continue',
			status: 'error',
		})
	}
}
