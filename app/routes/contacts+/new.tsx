import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {prisma} from '~/utils/db.server'
import {SalesforceApi} from '~/utils/salesforce/api.server'
import {ContactForm} from './__contact_form'

export async function loader({request}: LoaderFunctionArgs) {
	const client = await requireClient(request)
	await requireUser(request)

	const connection = await prisma.connection.findUnique({
		where: {
			clientId_providerName: {
				clientId: client.id,
				providerName: 'salesforce',
			},
		},
	})

	invariantResponse(connection, 'Salesforce connection not found', {
		status: 404,
	})

	const salesforce = new SalesforceApi({
		clientId: client.id,
		connection: connection,
	})

	console.log(salesforce.describeObject('Account'))

	return json({})
}

export default function NewContact() {
	return (
		<>
			<h2 className="heading mb-4">Enter your contact details</h2>
			<div className="grid sm:grid-cols-3">
				<ContactForm />
			</div>
		</>
	)
}
