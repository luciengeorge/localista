import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {CustomerRow} from '~/components/customer_row.tsx'
import {CustomerAddIcon} from '~/components/icons/customer_add_icon'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {prisma} from '~/utils/db.server.ts'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)
	const customers = await prisma.customer.findMany({
		where: {clientId: client.id},
		omit: {createdAt: true, updatedAt: true, clientId: true},
		include: {customFields: true},
	})

	return json({customers})
}

export default function Customers() {
	const {customers} = useLoaderData<typeof loader>()
	const customer = customers[0]

	return (
		<div className="flex flex-col h-full">
			<div className="sm:flex sm:items-center">
				<div className="sm:flex-auto">
					<h2 className="heading">Customers</h2>
				</div>
				<div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
					<button
						type="button"
						className="block rounded-md bg-primary-600 px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
					>
						Add customer
					</button>
				</div>
			</div>
			{customers.length === 0 ? (
				<div className="grow flex flex-col items-center justify-center gap-10">
					<h3>You don't have any customers yet</h3>
					<div>
						<Link
							to="./new"
							className="group flex flex-col items-center justify-center gap-4"
						>
							<CustomerAddIcon className="mx-auto w-24 h-24" />
							<span className="text-center">Add your first customer now</span>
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
				<div className="mt-8 flow-root px-4 sm:px-6 lg:px-8">
					<div className="-mx-4 -my-2 sm:-mx-6 lg:-mx-8">
						<div className="inline-block min-w-full py-2 align-middle">
							<table className="min-w-full border-separate border-spacing-0">
								<thead>
									<tr>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 pl-4 pr-3 backdrop-blur backdrop-filter sm:pl-6 lg:pl-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Name
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 hidden border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter lg:table-cell px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											CRM ID
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Type
										</th>
										{customer?.customFields.map(customField => (
											<th
												key={customField.id}
												scope="col"
												className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
											>
												{customField.key}
											</th>
										))}
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 pl-3 pr-4 backdrop-blur backdrop-filter sm:pr-6 lg:pr-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500"
										>
											<span className="sr-only">Edit</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{customers.map((customer, index) => (
										<CustomerRow
											key={customer.id}
											customer={customer}
											total={customers.length}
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
