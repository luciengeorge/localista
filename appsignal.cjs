const {Appsignal} = require('@appsignal/nodejs')
const {RemixInstrumentation} = require('opentelemetry-instrumentation-remix')

new Appsignal({
	active: true || process.env.NODE_ENV === 'production',
	name: 'Localista',
	pushApiKey: process.env.APPSIGNAL_PUSH_API_KEY,
	additionalInstrumentations: [new RemixInstrumentation()],
	disableDefaultInstrumentations: ['@opentelemetry/instrumentation-express'],
})
