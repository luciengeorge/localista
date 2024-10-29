import {Appsignal} from '@appsignal/nodejs'
// import * as Sentry from '@sentry/remix'
import {RemixInstrumentation} from 'opentelemetry-instrumentation-remix'

export function init() {
	// Sentry.init({
	// 	dsn: process.env.SENTRY_DSN,
	// 	tracesSampleRate: process.env.NODE_ENV === 'production' ? 1 : 0,
	// 	autoInstrumentRemix: true,
	// 	environment: process.env.NODE_ENV,
	// 	integrations: [Sentry.httpIntegration(), Sentry.prismaIntegration()],
	// 	tracesSampler(samplingContext) {
	// 		// ignore healthcheck transactions by other services (consul, etc.)
	// 		if (samplingContext.request?.url?.includes('/healthcheck')) {
	// 			return 0
	// 		}
	// 		return 1
	// 	},
	// 	beforeSendTransaction(event) {
	// 		// ignore all healthcheck related transactions
	// 		//  note that name of header here is case-sensitive
	// 		if (event.request?.headers?.['x-healthcheck'] === 'true') {
	// 			return null
	// 		}

	// 		return event
	// 	},
	// 	ignoreErrors: [
	// 		// Add any other errors you want to ignore
	// 		'Request to /lookout failed',
	// 	],
	// 	beforeSend(event) {
	// 		// Ignore events related to the /lookout endpoint
	// 		if (event.request?.url?.includes('/lookout')) {
	// 			return null
	// 		}
	// 		return event
	// 	},
	// })
	new Appsignal({
		active: process.env.NODE_ENV === 'production',
		name: 'Localista',
		pushApiKey: process.env.APPSIGNAL_PUSH_API_KEY,
		additionalInstrumentations: [new RemixInstrumentation()],
		disableDefaultInstrumentations: ['@opentelemetry/instrumentation-express'],
	})
}
