import {task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server.ts'
import {type ProviderUser} from '~/utils/providers/provider.ts'
import {handleSalesforceCallback} from '~/utils/salesforce/utils.server.ts'

export const postSalesforceConnectionTask = task({
	id: 'post-salesforce-connection',
	run: async ({profile, clientId}: {profile: ProviderUser; clientId: string}) =>
		await handleSalesforceCallback({
			profile,
			clientId,
		}),
	handleError: async ({clientId}, error) => {
		console.error(error)
		await prisma.customer.deleteMany({where: {clientId: clientId}})
		await prisma.url.deleteMany({where: {clientId: clientId}})
	},
})
