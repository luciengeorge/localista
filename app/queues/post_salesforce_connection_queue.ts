import {Queue} from 'quirrel/vercel'
import {type ProviderUser} from '~/utils/providers/provider.ts'
// import {
// 	handleSalesforceCallback,
// 	type SalesforcePartialConnection,
// } from '~/utils/salesforce/utils.server.ts'

export default Queue(
	'/queues/post_salesforce_connection',
	async ({
		profile,
		clientId,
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
)
