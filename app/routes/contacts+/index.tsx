import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {ContactRow} from '~/components/contact_row'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {SalesforceApi} from '~/utils/salesforce/api.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)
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

	const contacts = await prisma.contact.findMany({
		where: {account: {clientId: client.id}},
		omit: {createdAt: true, updatedAt: true, accountId: true},
	})
	const salesforce = new SalesforceApi({
		clientId: client.id,
		connection: connection,
	})

	const salesforceContacts = await salesforce.getContacts()
	console.log(salesforceContacts)

	return json({contacts})
}

export default function Contacts() {
	const {contacts} = useLoaderData<typeof loader>()
	// const contact = contacts[0]

	return (
		<div className="flex flex-col h-full">
			<div className="sm:flex sm:items-center">
				<div className="sm:flex-auto">
					<h2 className="heading">Contacts</h2>
				</div>
				<div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
					<Link
						to="./new"
						className="block rounded-md bg-primary-600 px-3 py-2 text-center text-sm font-semibold !text-white shadow-sm hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
					>
						Add contact
					</Link>
				</div>
			</div>
			{contacts.length === 0 ? (
				<div className="grow flex flex-col items-center justify-center gap-10">
					<h3>You don't have any contacts yet</h3>
					<div>
						<Link
							to="./new"
							className="group flex flex-col items-center justify-center gap-4"
						>
							<ContactAddIcon className="mx-auto w-24 h-24" />
							<span className="text-center">Add your first contact now</span>
						</Link>
						<span>
							or connect to your CRM{' '}
							<Link to="/settings" className="underline">
								here
							</Link>
						</span>
					</div>
				</div>
			) : (
				<div className="mt-8 flow-root">
					<div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
						<div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
							<table className="min-w-full divide-y divide-gray-300">
								<thead>
									<tr>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 pl lg:pl-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950 sm:pl-0"
										>
											Name
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Type
										</th>
										{/* {contact?.customFields.map(customField => (
											<th
												key={customField.id}
												scope="col"
												className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
											>
												{customField.key.slice(0, -3)}
											</th>
										))} */}
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 pl sm:pr-6 lg:pr-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											<span className="sr-only">Edit</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{contacts.map((contact, index) => (
										<ContactRow
											key={contact.id}
											contact={contact}
											total={contacts.length}
											index={index}
										/>
									))}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			)}
		</div>
	)
}
