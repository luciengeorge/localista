import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {type TrackOpenWebhookSchema} from '~/utils/email_engine.server'

export const handleTrackOpenEmailWebhookTask = task({
	id: 'handle-track-open-email-webhook',
	run: async ({data}: {data: z.infer<typeof TrackOpenWebhookSchema>}) => {
		// TODO
	},
})
