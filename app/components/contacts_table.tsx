import {ChevronDownIcon} from '@heroicons/react/24/outline'
import {PlusCircleIcon} from '@heroicons/react/24/solid'
import {CustomFieldDataType, type CustomField} from '@prisma/client'
import {Link, useFetcher, useSearchParams} from '@remix-run/react'
import diff from 'arr-diff'
import {capitalCase} from 'change-case'
import {useCallback, useEffect, useRef, useState} from 'react'
import {match} from 'ts-pattern'
import {FETCHER_KEY, type action} from '~/routes/contacts'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {cn, isEmpty} from '~/utils/misc'
import {ContactHeader} from './contact_header'
import {ContactPanel} from './contact_panel'
import {ContactRow} from './contact_row'
import {CustomFieldFormDialog} from './custom_field_form_dialog'
import {EyeIcon} from './icons/eye_icon'
import {EyeSlashIcon} from './icons/eye_slash_icon'
import {FilterHorizontalIcon} from './icons/filter_horizontal_icon'
import {Pagination} from './pagination'
import {SearchForm} from './search_form'
import {Button, buttonVariants} from './ui/button'
import {
	NavigationMenu,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	navigationMenuTriggerStyle,
} from './ui/navigation-menu'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'
import {Table, TableBody, TableHead, TableHeader, TableRow} from './ui/table'

export const CONTACT_IDS_KEY = 'ids[]'

export type Action =
	| {type: 'link'; to: string; text: string; id: string}
	| {
			type: 'button'
			text: string
			id: string
			onClick?: React.MouseEventHandler<HTMLButtonElement>
	  }

export function ContactsTable({
	visibleColumns,
	hiddenColumns,
	columns,
	contacts,
	pagination,
	visibleCustomFields,
	children,
	actions = [],
}: {
	visibleColumns: Array<string>
	hiddenColumns: Array<string>
	columns: Array<string>
	contacts: Array<EditableContact>
	pagination: {
		totalPages: number
		currentPage: number
	}
	visibleCustomFields: Array<
		Pick<CustomField, 'id' | 'name' | 'label' | 'datatype'>
	>
	children?: React.ReactNode
	actions?: Array<Action>
}) {
	const [contactId, setContactId] = useState<string | null>(null)
	const [indeterminate, setIndeterminate] = useState(false)
	const [checked, setChecked] = useState(false)
	const [searchParams, setSearchParams] = useSearchParams()
	const selectedContactIds = searchParams.getAll(CONTACT_IDS_KEY) || []
	const [selectedContacts, setSelectedContacts] =
		useState<Array<string>>(selectedContactIds)
	const [customFieldDialogOpen, setCustomFieldDialogOpen] = useState(false)
	const [selectedColumns, setSelectedColumns] = useState(hiddenColumns)
	const fetcher = useFetcher<typeof action>({
		key: FETCHER_KEY,
	})
	const checkbox = useRef<HTMLInputElement>(null)
	const contactIds = contacts.map(contact => contact.id)

	const handleOnClick = useCallback(
		(event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
			event.preventDefault()
			const value = event.currentTarget.dataset.value as string
			setSelectedColumns(prev => {
				if (prev.includes(value)) {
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
				action: '/contacts',
			})
		},
		[fetcher, selectedColumns],
	)

	function toggleAll() {
		setSelectedContacts(prev => {
			if (checked || indeterminate) {
				return diff(prev, contactIds)
			} else {
				return [...prev, ...contactIds]
			}
		})
		setChecked(!checked && !indeterminate)
		setIndeterminate(false)
	}

	useEffect(() => {
		if (!checkbox.current) return

		const isIndeterminate =
			selectedContacts.length > 0 && selectedContacts.length < contacts.length
		setChecked(diff(contactIds, selectedContacts)?.length === 0)
		setIndeterminate(isIndeterminate)
		checkbox.current.indeterminate = isIndeterminate
	}, [contactIds, contacts, contacts.length, selectedContacts])

	useEffect(() => {
		setSearchParams(prev => {
			prev.delete(CONTACT_IDS_KEY)
			selectedContacts.forEach(contactId => {
				prev.append(CONTACT_IDS_KEY, contactId)
			})

			return prev
		})
	}, [selectedContacts, setSearchParams])

	return (
		<>
			<div className="sm:flex sm:items-center justify-between my-2 gap-10">
				<div className="flex items-center grow gap-3">
					<div className="max-w-lg grow">
						<SearchForm />
					</div>

					{selectedContacts.length > 0 ? (
						<div className="flex items-center justify-center h-9">
							<NavigationMenu className="bg-white border rounded-xl shadow">
								<NavigationMenuList className="bg-white rounded-xl">
									<NavigationMenuItem className="bg-white rounded-l-xl">
										<NavigationMenuLink
											className={cn(
												navigationMenuTriggerStyle(),
												'bg-white !rounded-l-xl cursor-pointer hover:!bg-secondary-50 hover:!text-accent-foreground',
											)}
										>
											Delete
										</NavigationMenuLink>
									</NavigationMenuItem>
									<NavigationMenuItem className="bg-white rounded-md">
										<NavigationMenuLink
											className={cn(
												navigationMenuTriggerStyle(),
												'bg-white !rounded-md cursor-pointer hover:!bg-secondary-50 hover:!text-accent-foreground',
											)}
										>
											Update
										</NavigationMenuLink>
									</NavigationMenuItem>
									<NavigationMenuItem className="bg-white rounded-r-xl">
										<NavigationMenuLink
											className={cn(
												navigationMenuTriggerStyle(),
												'bg-white !rounded-r-xl cursor-pointer hover:!bg-secondary-50 hover:!text-accent-foreground',
											)}
										>
											Create
										</NavigationMenuLink>
									</NavigationMenuItem>
								</NavigationMenuList>
							</NavigationMenu>
						</div>
					) : null}
				</div>
				<div className="mt-4 sm:mt-0 flex gap-3 shrink-0 justify-end">
					{actions.length > 0 ? (
						<Popover>
							<PopoverTrigger
								className={cn(buttonVariants({variant: 'default'}), 'gap-3')}
							>
								<span>More</span> <ChevronDownIcon className="size-3" />
							</PopoverTrigger>
							<PopoverContent>
								{actions.map(action =>
									match(action)
										.with({type: 'link'}, ({to, text, id}) => (
											<Link
												to={to}
												key={id}
												className="block px-4 py-2 text-sm hover:bg-gray-100 hover:text-gray-900 text-gray-700"
											>
												{text}
											</Link>
										))
										.with({type: 'button'}, ({text, onClick, id}) => (
											<button
												type="button"
												onClick={onClick}
												key={id}
												className="block w-full px-4 py-2 text-sm text-left hover:bg-gray-100 hover:text-gray-900 text-gray-700 ring-0 outline-0"
											>
												{text}
											</button>
										))
										.exhaustive(),
								)}
							</PopoverContent>
						</Popover>
					) : null}
					<Popover>
						<PopoverTrigger
							className={cn(buttonVariants({variant: 'outline'}), 'gap-3')}
						>
							<FilterHorizontalIcon className="size-4" aria-hidden="true" />
							View
						</PopoverTrigger>

						<PopoverContent align="end">
							<div className="px-4 py-3 bg-gray-100 rounded-t-lg">
								<p className="text-sm">Toggle columns</p>
							</div>
							<div className="py-1">
								{columns.map(column => (
									<button
										key={column}
										type="button"
										onClick={handleOnClick}
										data-value={column}
										className={cn(
											'flex justify-between w-full px-4 py-2 text-sm text-left hover:bg-gray-100 hover:text-gray-900 text-gray-700 gap-3',
											{
												'!line-through !text-gray-500':
													hiddenColumns.includes(column),
											},
										)}
									>
										{capitalCase(column)}
										{hiddenColumns.includes(column) ? (
											<EyeSlashIcon className="size-4" />
										) : (
											<EyeIcon className="size-4 text-primary" />
										)}
									</button>
								))}
							</div>
						</PopoverContent>
					</Popover>
				</div>
			</div>
			{isEmpty(contacts) ? (
				children
			) : (
				<div className="mt-8 relative flex flex-col">
					<div className="flow-root">
						<div className="inline-block min-w-full align-middle table-wrapper">
							<Table className="table-spacing w-full border-collapse">
								<TableHeader>
									<TableRow>
										<TableHead className="th" scope="col">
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
										</TableHead>
										<TableHead className="th" scope="col">
											<span className="sr-only">Photo</span>
										</TableHead>
										{visibleColumns.map(column => (
											<TableHead
												className={cn('th', {
													'min-w-64': column === 'tags',
												})}
												key={column}
												scope="col"
											>
												<ContactHeader
													column={column}
													selectedColumns={selectedColumns}
													setSelectedColumns={setSelectedColumns}
													sortingEnabled={
														!['tags', 'phoneNumber', 'description'].includes(
															column,
														)
													}
												/>
											</TableHead>
										))}
										{visibleCustomFields.map(customField => (
											<TableHead
												key={customField.id}
												scope="col"
												className="th"
											>
												<ContactHeader
													column={customField.name}
													customFieldDataType={customField.datatype}
													selectedColumns={selectedColumns}
													setSelectedColumns={setSelectedColumns}
													customFieldId={customField.id}
													key={customField.id}
													sortingEnabled={
														customField.datatype !==
															CustomFieldDataType.SELECT &&
														customField.datatype !==
															CustomFieldDataType.MONEY &&
														customField.datatype !== CustomFieldDataType.PHONE
													}
												/>
											</TableHead>
										))}
										<TableHead className="th" scope="col">
											<Button
												variant="link"
												className="gap-2 px-0"
												onClick={() => setCustomFieldDialogOpen(true)}
											>
												<span className="">Add column</span>{' '}
												<PlusCircleIcon className="size-5" />
											</Button>
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{contacts.map(contact => (
										<ContactRow
											key={contact.id}
											contact={contact}
											page={pagination.currentPage}
											setContactId={setContactId}
											visibleColumns={visibleColumns}
											selectedContacts={selectedContacts}
											setSelectedContacts={setSelectedContacts}
										/>
									))}
								</TableBody>
							</Table>
						</div>
					</div>
					<div className="flex items-center justify-between w-full py-8">
						<span className="shrink-0">
							{selectedContacts.length > 0
								? `${selectedContacts.length} contact${selectedContacts.length === 1 ? '' : 's'} selected`
								: null}
						</span>
						<Pagination pagination={pagination} base="/contacts" />
					</div>
				</div>
			)}
			<ContactPanel contactId={contactId} setContactId={setContactId} />
			<CustomFieldFormDialog
				open={customFieldDialogOpen}
				setOpen={setCustomFieldDialogOpen}
			/>
		</>
	)
}

export function EmptyState({children}: {children: React.ReactNode}) {
	return (
		<div className="grow flex flex-col items-center justify-center gap-10">
			{children}
		</div>
	)
}
