import {TriggerClient} from '@trigger.dev/sdk'
import {createHash} from 'node:crypto'

export const TRIGGER_BATCH_SIZE_LIMIT = 500

export const client = new TriggerClient({
	id: 'localista-POzH',
	apiKey: process.env.TRIGGER_SECRET_KEY,
	apiUrl: process.env.TRIGGER_API_URL,
})

export function hash(payload: any): string {
	const hash = createHash('sha256')
	hash.update(JSON.stringify(payload))
	return hash.digest('hex')
}
