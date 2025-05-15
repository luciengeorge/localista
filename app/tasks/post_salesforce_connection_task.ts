import {type ProviderUser} from '@/utils/providers/provider.ts'
import {task} from '@trigger.dev/sdk/v3'
// import {
// 	handleSalesforceCallback,
// 	type SalesforcePartialConnection,
// } from '@/utils/salesforce/utils.server.ts'

export const postSalesforceConnectionTask = task({
	id: 'post-salesforce-connection',
	run: async ({
		profile: _profile,
		clientId: _clientId,
		// connection,
	}: {
		profile: ProviderUser
		clientId: string
		// connection: SalesforcePartialConnection
	}) => {},
	// await handleSalesforceCallback({
	// 	profile,
	// 	clientId,
	// 	connection,
	// }),
	handleError: async ({clientId: _clientId}, error) => {
		console.error(error)
		// await prisma.account.deleteMany({where: {clientId: clientId}})
		// await prisma.url.deleteMany({where: {clientId: clientId}})
	},
})
