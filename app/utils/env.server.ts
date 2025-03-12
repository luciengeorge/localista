import {z} from 'zod'

export const schema = z.object({
	NODE_ENV: z.enum(['production', 'development', 'test'] as const),
	UNIFIED_API_TOKEN: z.string(),
	UNIFIED_WORKSPACE_ID: z.string(),
	DATABASE_URL: z.string(),
	DOMAIN: z.string(),
	DIRECT_URL: z.string(),
	TOAST_SECRET: z.string(),
	SESSION_SECRET: z.string(),
	CSRF_SECRET: z.string(),
	CRM_SECRET: z.string(),
	VERIFY_SECRET: z.string(),
	HONEYPOT_SECRET: z.string(),
	RESEND_API_KEY: z.string(),
	SALESFORCE_CLIENT_ID: z.string(),
	SALESFORCE_CLIENT_SECRET: z.string(),
	TRIGGER_SECRET_KEY: z.string(),
	TRIGGER_API_URL: z.string(),
	TRIGGER_PROJECT_ID: z.string(),
	CLOUDFLARE_API_TOKEN: z.string(),
	CLOUDFLARE_ACCOUNT_ID: z.string(),
	GOOGLE_MAPS_API_KEY: z.string(),
	CONTACTS_SECRET: z.string(),
	NAVBAR_SECRET: z.string(),
	INSTAGRAM_APP_ID: z.string(),
	INSTAGRAM_APP_SECRET: z.string(),
	INSTAGRAM_CALLBACK_VERIFICATION_TOKEN: z.string(),
	GOOGLE_CLIENT_ID: z.string(),
	GOOGLE_CLIENT_SECRET: z.string(),
	EMAIL_ENGINE_TOKEN: z.string(),
	AWS_ACCESS_KEY: z.string(),
	AWS_SECRET_ACCESS_KEY: z.string(),
	PASSCREATOR_API_KEY: z.string(),
	REGISTRATION_SECRET: z.string(),
	POSTHOG_PROJECT_ID: z.string(),
	TEMPLATE_SECRET: z.string(),
	APPSIGNAL_PUSH_API_KEY: z.string(),
	APPSIGNAL_FRONTEND_KEY: z.string(),
	EMAIL_ENGINE_WEBHOOK_SECRET: z.string(),
	MICROSOFT_APPLICATION_ID: z.string(),
	ANTHROPIC_API_KEY: z.string(),
	IPSTACK_API_KEY: z.string(),
	FLY_IMAGE_REF: z.string(),
	GOOGLE_PROJECT_ID: z.string(),
	GOOGLE_DOCUMENT_OCR_PROCESSOR_ID: z.string(),
	GOOGLE_APPLICATION_CREDENTIALS: z.string(),
	CLIENT_SECRET: z.string(),
	APOLLO_API_KEY: z.string(),
	HUBSPOT_CLIENT_SECRET: z.string(),
	OAUTH_SIGNATURE: z.string(),
	CONTACTOUT_API_KEY: z.string(),
	PEOPLE_DATA_LABS_API_KEY: z.string(),
	ANY_MAIL_FINDER_API_KEY: z.string(),
	ROCKET_SEARCH_API_KEY: z.string(),
	OPENAI_API_KEY: z.string(),
	DEEPGRAM_API_KEY: z.string(),
	MISTRAL_API_KEY: z.string(),
})

declare global {
	namespace NodeJS {
		interface ProcessEnv extends z.infer<typeof schema> {}
	}
}

export function init(config?: Record<string, any>) {
	const parsed = schema.safeParse(config || process.env)

	if (parsed.success === false) {
		console.error(
			'❌ Invalid environment variables:',
			parsed.error.flatten().fieldErrors,
		)

		throw new Error('Invalid envirmonment variables')
	}
}

/**
 * This is used in both `entry.server.ts` and `root.tsx` to ensure that
 * the environment variables are set and globally available before the app is
 * started.
 *
 * NOTE: Do *not* add any environment variables in here that you do not wish to
 * be included in the client.
 * @returns all public ENV variables
 */
export function getEnv() {
	return {
		MODE: process.env.NODE_ENV,
		POSTHOG_PROJECT_ID: process.env.POSTHOG_PROJECT_ID,
		APPSIGNAL_FRONTEND_KEY: process.env.APPSIGNAL_FRONTEND_KEY,
		FLY_IMAGE_REF: process.env.FLY_IMAGE_REF,
	}
}

type ENV = ReturnType<typeof getEnv>

declare global {
	var ENV: ENV
	interface Window {
		ENV: ENV
	}
}
