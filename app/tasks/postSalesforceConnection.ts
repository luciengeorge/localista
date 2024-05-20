import {task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server'
import {type ProviderUser} from '~/utils/providers/provider'
import {handleSalesforceCallback} from '~/utils/salesforce/utils.server'

export const postSalesforceConnection = task({
	id: 'post-salesforce-connection',
	run: async ({
		request,
		profile,
		clientId,
	}: {
		request: Request
		profile: ProviderUser
		clientId: string
	}) => await handleSalesforceCallback({request, profile, clientId}),
	handleError: async ({clientId}, error) => {
		console.log(error)
		await prisma.customer.deleteMany({where: {clientId: clientId}})
		await prisma.url.deleteMany({where: {clientId: clientId}})
	},
})
