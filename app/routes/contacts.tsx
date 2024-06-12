import {CustomFieldType} from '@prisma/client'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, Outlet, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {buttonVariants} from '~/components/button'
import {ContactPanel} from '~/components/contact_panel'
import {ContactRow} from '~/components/contact_row'
import {Dropzone} from '~/components/dropzone'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
import {Pagination} from '~/components/pagination'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {prisma} from '~/utils/db.server.ts'

const PAGE_SIZE = 10
const BASE = 10

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)
	const url = new URL(request.url)
	const searchParams = url.searchParams
	const page = searchParams.get('page') || '1'
	const pageNumber = parseInt(page, BASE)
	const pageSize = PAGE_SIZE
	const connection = await prisma.connection.findUnique({
		where: {
			clientId_providerName: {
				clientId: client.id,
				providerName: 'salesforce',
			},
		},
		select: {
			id: true,
			accessToken: true,
			refreshToken: true,
			instanceUrl: true,
		},
	})

	const customFields = await prisma.customField.findMany({
		where: {clientId: client.id, type: CustomFieldType.CONTACT},
		select: {id: true, name: true, label: true},
	})

	const totalContactCount = await prisma.contact.count({
		where: {clientId: client.id},
	})
	const totalPages = Math.ceil(totalContactCount / pageSize)
	const contacts = await prisma.contact.findMany({
		take: pageSize,
		skip: (pageNumber - 1) * pageSize,
		where: {clientId: client.id},
		omit: {createdAt: true, updatedAt: true, accountId: true, clientId: true},
		include: {
			contactCustomFields: {
				select: {
					id: true,
					customFieldId: true,
					value: true,
				},
			},
		},
		orderBy: {createdAt: 'asc'},
	})

	return json({
		client,
		contacts,
		pagination: {
			currentPage: pageNumber,
			totalPages,
		},
		connection,
		customFields,
	})
}

export default function Contacts() {
	const {contacts, connection, customFields, pagination} =
		useLoaderData<typeof loader>()
	const [contactId, setContactId] = useState<string | null>(null)
	// const [useCsvKey, setUseCsvKey] = useState<string | null>(null)
	// useEffect(() => {
	// 	setUseCsvKey(ENV.USE_CSV_IMPORTER_KEY)
	// }, [])

	return (
		<div className="flex flex-col h-full">
			<div className="sm:flex sm:items-center">
				<div className="sm:flex-auto">
					<h2 className="heading">Contacts</h2>
				</div>
				<div className="mt-4 sm:mt-0 flex gap-3">
					<Link to="./new" className={buttonVariants({variant: 'primary'})}>
						Add contact
					</Link>
					{/* {useCsvKey ? (
						<UseCSV
							user={{id: client.id}}
							importerKey={useCsvKey}
							render={openModal => (
								<Button onClick={openModal} variant="outline">
									Import Data
								</Button>
							)}
						>
							Import Data
						</UseCSV>
					) : null} */}
					<Dropzone />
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
						{connection ? null : (
							<span>
								or connect to your CRM{' '}
								<Link to="/settings" className="underline">
									here
								</Link>
							</span>
						)}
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
											<span className="sr-only">Photo</span>
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Salutation
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Name
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Email
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Phone
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Mobile Phone
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Birthdate
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Title
										</th>
										{customFields.map(customField => (
											<th
												key={customField.id}
												scope="col"
												className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
											>
												{customField.label}
											</th>
										))}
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
											instanceUrl={connection?.instanceUrl}
											customFields={customFields}
											page={pagination.currentPage}
											setContactId={setContactId}
										/>
									))}
								</tbody>
							</table>
						</div>
					</div>
					<Pagination pages={pagination?.totalPages || 0} />
				</div>
			)}
			<ContactPanel contactId={contactId} setContactId={setContactId} />
			<Outlet />
		</div>
	)
}
