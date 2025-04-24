/* eslint-disable no-undef */
const {Appsignal} = require('@appsignal/nodejs')
const {RemixInstrumentation} = require('opentelemetry-instrumentation-remix')

new Appsignal({
	active: process.env.NODE_ENV === 'production',
	name: 'Localista',
	pushApiKey: 'befe126d-1b9c-4c89-8abd-d01eae1f6e68',
	additionalInstrumentations: [new RemixInstrumentation()],
	disableDefaultInstrumentations: ['@opentelemetry/instrumentation-express'],
	revision: process.env.FLY_IMAGE_REF?.split(':')[1],
	requestHeaders: [
		'referer',
		'referrer',
		'x-forwarded-for',
		'user-agent',
		'forwarded',
	],
})
