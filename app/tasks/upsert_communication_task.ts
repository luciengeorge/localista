import {task} from '@trigger.dev/sdk/v3'
import {upsertCommunication} from '~/utils/communication/communication.server'

export const UPSERT_COMMUNICATION_TASK_ID = 'upsert-communication-task'

export const upsertCommunicationTask = task({
	id: UPSERT_COMMUNICATION_TASK_ID,
	run: upsertCommunication,
})
