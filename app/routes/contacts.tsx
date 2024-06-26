import {
	Menu,
	MenuButton,
	MenuItem,
	MenuItems,
	Transition,
} from '@headlessui/react'
import {
	ChevronDownIcon,
	EllipsisVerticalIcon,
} from '@heroicons/react/24/outline'
import {CheckIcon} from '@heroicons/react/24/solid'
import {CustomFieldType} from '@prisma/client'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {
	Link,
	Outlet,
	useFetcher,
	useLoaderData,
	useSearchParams,
} from '@remix-run/react'
import {capitalCase} from 'change-case'
import clsx from 'clsx'
import {useCallback, useLayoutEffect, useRef, useState} from 'react'
import {match} from 'ts-pattern'
import {buttonVariants} from '~/components/button'
import {ContactPanel} from '~/components/contact_panel'
import {ContactRow} from '~/components/contact_row'
import {GroupForm} from '~/components/group_form'
import {CancelIcon} from '~/components/icons/cancel_icon'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
import {Pagination} from '~/components/pagination'
import {SearchForm} from '~/components/search_form'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {
	crmCookieKey,
	crmStorage,
	getCrmExpirationDate,
} from '~/utils/crm.server'
import {prisma} from '~/utils/db.server.ts'
import {isEmpty} from '~/utils/misc'
import {type EditableContact} from './contacts+/__contact_form'
import {ContactSchema} from './contacts_+/import'

const PAGE_SIZE = 30
const BASE = 10
type Action =
	| {type: 'link'; to: string; text: string; id: string}
	| {
			type: 'button'
			text: string
			id: string
			onClick?: React.MouseEventHandler<HTMLButtonElement>
	  }

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)
	const url = new URL(request.url)
	const searchParams = url.searchParams
	const searchQuery = searchParams.get('q')
	const page = searchParams.get('page') || '1'
	const pageNumber = parseInt(page, BASE)
	const pageSize = PAGE_SIZE
	const crmSession = await crmStorage.getSession(request.headers.get('cookie'))
	const hiddenColumns = (
		crmSession.get(crmCookieKey) ? JSON.parse(crmSession.get(crmCookieKey)) : []
	) as Array<string>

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
		select: {id: true, name: true, label: true, datatype: true},
	})
	const columns = [
		...Object.keys(ContactSchema.shape),
		...customFields.map(cf => cf.name),
	].filter(col => col !== 'photoUrl')
	const visibleCustomFields = customFields.filter(
		cf => !hiddenColumns.includes(cf.name),
	)
	const visibleColumns = columns.filter(
		col =>
			!hiddenColumns.includes(col) && !customFields.some(cf => cf.name === col),
	)

	const filter = searchQuery
		? {
				OR: [
					{firstName: {search: searchQuery}},
					{lastName: {search: searchQuery}},
					{email: {search: searchQuery}},
					{instagramHandle: {search: searchQuery}},
					{
						contactCustomFields: {
							some: {
								value: {search: searchQuery},
							},
						},
					},
				],
			}
		: {}

	const totalContactCount = await prisma.contact.count({
		where: {
			clientId: client.id,
			...filter,
		},
	})
	const totalPages = Math.ceil(totalContactCount / pageSize)
	const contacts = await prisma.contact.findMany({
		take: pageSize,
		skip: (pageNumber - 1) * pageSize,
		where: {clientId: client.id, ...filter},
		omit: {createdAt: true, updatedAt: true, accountId: true, clientId: true},
		include: {
			contactCustomFields: {
				select: {
					id: true,
					customFieldId: true,
					value: true,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {url: true},
					},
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
		visibleCustomFields,
		columns,
		visibleColumns,
		hiddenColumns,
	})
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)

	const columns = (await request.json()) as string[]

	const crmSession = await crmStorage.getSession(request.headers.get('cookie'))
	crmSession.set(crmCookieKey, JSON.stringify(columns))

	return json(
		{columns},
		{
			headers: {
				'set-cookie': await crmStorage.commitSession(crmSession, {
					expires: getCrmExpirationDate(),
				}),
			},
		},
	)
}

export default function Contacts() {
	const {
		contacts,
		connection,
		visibleCustomFields,
		pagination,
		columns,
		visibleColumns,
		hiddenColumns,
	} = useLoaderData<typeof loader>()
	const [contactId, setContactId] = useState<string | null>(null)
	const [selectedColumns, setSelectedColumns] = useState(hiddenColumns)
	const checkbox = useRef<HTMLInputElement>(null)
	const [checked, setChecked] = useState(false)
	const [indeterminate, setIndeterminate] = useState(false)
	const [selectedContacts, setSelectedContacts] = useState<
		Array<EditableContact>
	>([])
	const [open, setOpen] = useState(true)
	const fetcher = useFetcher<typeof action>()
	const [searchParams] = useSearchParams()
	const searchQuery = searchParams.get('q')
	const actions = [
		{
			type: 'link',
			to: './new',
			text: 'Add contact',
			id: 'add-contact',
		},
		{
			type: 'link',
			to: './import',
			text: 'Import contacts',
			id: 'import-contacts',
		},
		{
			type: 'button',
			text: 'New Group',
			id: 'new-group',
			onClick: () => setOpen(true),
		},
	] as Array<Action>

	useLayoutEffect(() => {
		if (!checkbox.current) return

		const isIndeterminate =
			selectedContacts.length > 0 && selectedContacts.length < contacts.length
		setChecked(selectedContacts.length === contacts.length)
		setIndeterminate(isIndeterminate)
		checkbox.current.indeterminate = isIndeterminate
	}, [contacts.length, selectedContacts])

	function toggleAll() {
		setSelectedContacts(checked || indeterminate ? [] : contacts)
		setChecked(!checked && !indeterminate)
		setIndeterminate(false)
	}

	const handleOnClick = useCallback(
		(event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
			event.preventDefault()
			const value = event.currentTarget.dataset.value as string
			setSelectedColumns(prev => {
				if (selectedColumns.includes(value)) {
					const index = prev.indexOf(value)
					prev.splice(index, 1)
				} else {
					prev.push(value)
				}
				return prev
			})

			fetcher.submit(selectedColumns, {
				method: 'POST',
				encType: 'application/json',
			})
		},
		[fetcher, selectedColumns],
	)

	return (
		<div className="flex flex-col h-[calc(100dvh-172px)]">
			<h2 className="heading">Contacts</h2>
			<div className="sm:flex sm:items-center justify-between my-2 gap-10">
				<div className="sm:w-3/4 md:w-1/2 lg:w-2/5">
					<SearchForm />
				</div>
				<div className="mt-4 sm:mt-0 flex gap-3 shrink-0 justify-end">
					<GroupForm open={open} setOpen={setOpen} />
					<Menu as="div">
						<MenuButton
							className={clsx(buttonVariants({variant: 'default'}), 'gap-3')}
						>
							<span>Actions</span> <ChevronDownIcon className="size-3" />
						</MenuButton>
						<Transition
							enter="transition ease-out duration-100"
							enterFrom="transform opacity-0 scale-95"
							enterTo="transform opacity-100 scale-100"
							leave="transition ease-in duration-75"
							leaveFrom="transform opacity-100 scale-100"
							leaveTo="transform opacity-0 scale-95"
						>
							<MenuItems className="absolute right-0 z-10 mt-2 w-56 origin-top-right divide-y divide-gray-100 rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
								{actions.map(action => (
									<MenuItem key={action.id}>
										{({focus}) =>
											match(action)
												.with({type: 'link'}, ({to, text}) => (
													<Link
														to={to}
														className={clsx(
															focus
																? 'bg-gray-100 !text-gray-900'
																: 'text-gray-700',
															'block px-4 py-2 text-sm',
														)}
													>
														{text}
													</Link>
												))
												.with({type: 'button'}, ({text, onClick}) => (
													<button
														type="button"
														onClick={onClick}
														className={clsx(
															focus
																? 'bg-gray-100 !text-gray-900'
																: 'text-gray-700',
															'block w-full px-4 py-2 text-sm text-left',
														)}
													>
														{text}
													</button>
												))
												.run()
										}
									</MenuItem>
								))}
							</MenuItems>
						</Transition>
					</Menu>
					<Menu
						as="div"
						className="relative inline-block text-left shrink-0 h-full"
					>
						<div>
							<MenuButton
								className={clsx(buttonVariants({variant: 'link'}), 'gap-3')}
							>
								<span className="sr-only">hide columns</span>
								<EllipsisVerticalIcon className="size-6" aria-hidden="true" />
							</MenuButton>
						</div>

						<Transition
							enter="transition ease-out duration-100"
							enterFrom="transform opacity-0 scale-95"
							enterTo="transform opacity-100 scale-100"
							leave="transition ease-in duration-75"
							leaveFrom="transform opacity-100 scale-100"
							leaveTo="transform opacity-0 scale-95"
						>
							<MenuItems className="absolute right-0 z-10 mt-2 w-56 origin-top-right divide-y divide-gray-100 rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
								<div className="px-4 py-3 bg-gray-100 rounded-t-lg">
									<p className="text-sm">Hide columns</p>
								</div>
								<div className="py-1">
									{columns.map(column => (
										<MenuItem key={column}>
											{({focus}) => (
												<button
													type="button"
													onClick={handleOnClick}
													data-value={column}
													className={clsx(
														focus
															? 'bg-gray-100 !text-gray-900'
															: 'text-gray-700',
														'flex justify-between w-full px-4 py-2 text-sm text-left',
														{
															'!line-through !text-gray-500':
																hiddenColumns.includes(column),
														},
													)}
												>
													{capitalCase(column)}
													{hiddenColumns.includes(column) ? (
														<CancelIcon className="size-4" />
													) : (
														<CheckIcon className="size-4 text-primary" />
													)}
												</button>
											)}
										</MenuItem>
									))}
								</div>
							</MenuItems>
						</Transition>
					</Menu>
				</div>
			</div>
			{isEmpty(contacts) ? (
				<div className="grow flex flex-col items-center justify-center gap-10">
					<h3>
						{searchQuery
							? 'No results found'
							: "You don't have any contacts yet"}
					</h3>
					<div>
						<Link
							to="./new"
							className="group flex flex-col items-center justify-center gap-4"
						>
							<ContactAddIcon className="mx-auto w-24 h-24" />
							<span className="text-center">
								{searchQuery
									? 'Add more contacts now'
									: 'Add your first contact now'}
							</span>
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
				<div className="mt-8 relative flex flex-col">
					<div className="-mx-4 -my-2 sm:-mx-6 lg:-mx-8 overflow-y-scroll overflow-x-scroll">
						<div className="inline-block w-full align-middle sm:px-6 lg:px-8 overflow-x-scroll">
							<table className="divide-y divide-gray-300 w-full table-auto overflow-x-scroll">
								<thead>
									<tr>
										<th
											scope="col"
											className="relative px-7 sm:w-12 sm:px-6 border-b border-secondary-100 bg-secondary-100 pl lg:pl-8 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950 sm:pl-0"
										>
											<label htmlFor="bulk-select" className="sr-only">
												Select all
											</label>
											<input
												id="bulk-select"
												type="checkbox"
												className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
												ref={checkbox}
												checked={checked}
												onChange={toggleAll}
											/>
										</th>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 pl lg:pl-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950 sm:pl-0"
										>
											<span className="sr-only">Photo</span>
										</th>
										{visibleColumns.map(column => (
											<th
												key={column}
												scope="col"
												className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
											>
												{capitalCase(column)}
											</th>
										))}
										{visibleCustomFields.map(customField => (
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
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-xs"
										>
											<span className="sr-only">actions</span>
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
											customFields={visibleCustomFields}
											page={pagination.currentPage}
											setContactId={setContactId}
											visibleColumns={visibleColumns}
											selectedContacts={selectedContacts}
											setSelectedContacts={setSelectedContacts}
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
