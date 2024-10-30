import {task} from '@trigger.dev/sdk/v3'

export const handleFramerSubmissionTask = task({
	id: 'framer-submission',
	run: async (payload: any) => {
		console.log(payload)
	},
})
