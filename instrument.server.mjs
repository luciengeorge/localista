import {PrismaInstrumentation} from '@prisma/instrumentation'
import {nodeProfilingIntegration} from '@sentry/profiling-node'
import * as Sentry from '@sentry/react-router'
import process from 'node:process'

Sentry.init({
	dsn: process.env.SENTRY_DSN,
	environment: process.env.NODE_ENV,
	enabled: process.env.NODE_ENV === 'production',
	release: process.env.VERCEL_GIT_COMMIT_SHA,
	// Adds request headers and IP for users, for more info visit:
	// https://docs.sentry.io/platforms/javascript/guides/react-router/configuration/options/#sendDefaultPii
	sendDefaultPii: true,
	integrations: [
		Sentry.prismaIntegration({
			prismaInstrumentation: new PrismaInstrumentation(),
		}),
		Sentry.httpIntegration(),
		nodeProfilingIntegration(),
	],
})
