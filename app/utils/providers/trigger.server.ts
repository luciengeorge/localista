import {TriggerClient} from '@trigger.dev/sdk'

export const TRIGGER_BATCH_SIZE_LIMIT = 500
export const ENRICHMENT_QUEUE = 'enrichment'
export const EMAILS_QUEUE = 'emails'

export const client = new TriggerClient({
	id: 'localista-POzH',
	apiKey: process.env.TRIGGER_SECRET_KEY,
	apiUrl: process.env.TRIGGER_API_URL,
})
