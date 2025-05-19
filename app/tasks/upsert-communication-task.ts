import {upsertCommunication} from '@/utils/communication/communication.server'
import {task} from '@trigger.dev/sdk/v3'

export const UPSERT_COMMUNICATION_TASK_ID = 'upsert-communication-task'

export const upsertCommunicationTask = task({
	id: UPSERT_COMMUNICATION_TASK_ID,
	run: upsertCommunication,
})
