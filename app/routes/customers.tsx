import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {getClient} from '~/utils/client.server'
import {SalesforceApi} from '~/utils/salesforce.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await getClient()
	const salesforceClient = new SalesforceApi(client.id)
	const customers = await salesforceClient.accounts()
	return json({customers})
}

export default function Customers() {
	return (
		<div>
			<h1>Customers</h1>
		</div>
	)
}
