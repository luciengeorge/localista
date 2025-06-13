import {z} from 'zod'

export const schema = z.object({
	ANY_MAIL_FINDER_API_KEY: z.string(),
	ANTHROPIC_API_KEY: z.string(),
	APOLLO_API_KEY: z.string(),
	CLIENT_SECRET: z.string(),
	CLOUDFLARE_ACCOUNT_ID: z.string(),
	CLOUDFLARE_API_TOKEN: z.string(),
	CONTACTOUT_API_KEY: z.string(),
	CONTACTS_SECRET: z.string(),
	CRM_SECRET: z.string(),
	CSRF_SECRET: z.string(),
	DATABASE_URL: z.string(),
	DATABASE_URL_UNPOOLED: z.string(),
	DEEPGRAM_API_KEY: z.string(),
	DOMAIN: z.string(),
	EMAIL_ENGINE_TOKEN: z.string(),
	EMAIL_ENGINE_WEBHOOK_SECRET: z.string(),
	FLY_IMAGE_REF: z.string(),
	GOOGLE_APPLICATION_CREDENTIALS: z.string(),
	GOOGLE_CLIENT_ID: z.string(),
	GOOGLE_CLIENT_SECRET: z.string(),
	GOOGLE_DOCUMENT_OCR_PROCESSOR_ID: z.string(),
	GOOGLE_MAPS_EMBED_CLIENT_API_KEY: z.string(),
	GOOGLE_PLACES_SERVER_API_KEY: z.string(),
	GOOGLE_PROJECT_ID: z.string(),
	HONEYPOT_SECRET: z.string(),
	HUBSPOT_CLIENT_SECRET: z.string(),
	INSTAGRAM_APP_ID: z.string(),
	INSTAGRAM_APP_SECRET: z.string(),
	INSTAGRAM_CALLBACK_VERIFICATION_TOKEN: z.string(),
	IPSTACK_API_KEY: z.string(),
	MICROSOFT_APPLICATION_ID: z.string(),
	MISTRAL_API_KEY: z.string(),
	NAVBAR_SECRET: z.string(),
	NODE_ENV: z.enum(['production', 'development', 'preview', 'test'] as const),
	OAUTH_SIGNATURE: z.string(),
	OPENAI_API_KEY: z.string(),
	PASSCREATOR_API_KEY: z.string(),
	PEOPLE_DATA_LABS_API_KEY: z.string(),
	POSTHOG_PROJECT_ID: z.string(),
	REGISTRATION_SECRET: z.string(),
	RESEND_API_KEY: z.string(),
	ROCKET_SEARCH_API_KEY: z.string(),
	SALESFORCE_CLIENT_ID: z.string(),
	SALESFORCE_CLIENT_SECRET: z.string(),
	SESSION_SECRET: z.string(),
	TEMPLATE_SECRET: z.string(),
	TOAST_SECRET: z.string(),
	TRIGGER_API_URL: z.string(),
	TRIGGER_PROJECT_ID: z.string(),
	TRIGGER_SECRET_KEY: z.string(),
	UNIFIED_API_TOKEN: z.string(),
	UNIFIED_WORKSPACE_ID: z.string(),
	VERIFY_SECRET: z.string(),
	OPENPANEL_CLIENT_ID: z.string(),
	OPENPANEL_SECRET: z.string(),
	OPENPANEL_ADMIN_CLIENT_ID: z.string(),
	OPENPANEL_ADMIN_SECRET: z.string(),
	OPENPANEL_PROJECT_ID: z.string(),
	STRIPE_PUBLISHABLE_KEY: z.string(),
	STRIPE_SECRET_KEY: z.string(),
	STRIPE_WEBHOOK_SIGNING_SECRET: z.string(),
	STRIPE_CONNECT_WEBHOOK_SIGNING_SECRET: z.string(),
	EMAIL_ENGINE_DOMAIN: z.string(),
	BLOG_DOMAIN: z.string(),
	SENTRY_DSN: z.string(),
	SENTRY_PROJECT: z.string(),
	SENTRY_AUTH_TOKEN: z.string(),
	SENTRY_ORG: z.string(),
	VERCEL_GIT_COMMIT_SHA: z.string(),
})

type EnvSchema = z.infer<typeof schema>
declare global {
	// eslint-disable-next-line @typescript-eslint/no-namespace
	namespace NodeJS {
		interface ProcessEnv extends EnvSchema {}
	}
}

export function init(config?: Record<string, unknown>) {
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
		OPENPANEL_CLIENT_ID: process.env.OPENPANEL_CLIENT_ID,
		FLY_IMAGE_REF: process.env.FLY_IMAGE_REF,
		SENTRY_DSN: process.env.SENTRY_DSN,
		VERCEL_GIT_COMMIT_SHA: process.env.VERCEL_GIT_COMMIT_SHA,
	}
}

type ENV = ReturnType<typeof getEnv>

declare global {
	// eslint-disable-next-line no-var
	var ENV: ENV
	interface Window {
		ENV: ENV
	}
}
