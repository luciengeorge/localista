import {logger, task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server'
import {type ProviderUser} from '~/utils/providers/provider'
import {handleSalesforceCallback} from '~/utils/salesforce/utils.server'

export const postSalesforceConnection = task({
	id: 'post-salesforce-connection',
	run: async ({
		request,
		profile,
		accessToken,
		connectionId,
		clientId,
	}: {
		request: Request
		profile: ProviderUser
		accessToken: string
		connectionId: string
		clientId: string
	}) => {
		logger.log(`postSalesforceConnection running: ${connectionId}`)
		await handleSalesforceCallback({request, profile, accessToken})
	},
	handleError: async ({connectionId, clientId}) => {
		// await prisma.connection.delete({where: {id: connectionId}}).catch(() => {})
		await prisma.customer.deleteMany({where: {clientId: clientId}})
		await prisma.url.deleteMany({where: {clientId: clientId}})
	},
})
