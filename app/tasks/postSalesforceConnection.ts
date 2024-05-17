import {logger, task} from '@trigger.dev/sdk/v3'
import {type ProviderUser} from '~/utils/providers/provider'
import {handleSalesforceCallback} from '~/utils/salesforce/utils.server'

export const postSalesforceConnection = task({
	id: 'post-salesforce-connection',
	run: async (
		{
			request,
			profile,
			accessToken,
		}: {request: Request; profile: ProviderUser; accessToken: string},
		{ctx},
	) => {
		logger.log('postSalesforceConnection running')
		await handleSalesforceCallback({request, profile, accessToken})
	},
})
