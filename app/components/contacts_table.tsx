import {
	AddCircleIcon,
	ArrowDown01Icon,
	FilterHorizontalIcon,
	ViewIcon,
	ViewOffIcon,
} from '@hugeicons/react'
import {CustomFieldDataType, type CustomField} from '@prisma/client'
import {Link, useFetcher} from '@remix-run/react'
import diff from 'arr-diff'
import {capitalCase} from 'change-case'
import {useCallback, useEffect, useRef, useState} from 'react'
import {match} from 'ts-pattern'
import {
	TOGGLE_COLUMN_INTENT,
	type action as contactsAction,
} from '~/routes/contacts'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {cn, computeNewIds, isEmpty} from '~/utils/misc'
import {ContactHeader} from './contact_header'
import {ContactPanel} from './contact_panel'
import {ContactRow} from './contact_row'
import {ContactsBulkActions} from './contacts_bulk_actions'
import {CustomFieldFormDialog} from './custom_field_form_dialog'
import {Pagination} from './pagination'
import {SearchForm} from './search_form'
import {Button, buttonVariants} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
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
	const [selectedContactIds, setSelectedContactIds] = useState<string[]>([])
	const [customFieldDialogOpen, setCustomFieldDialogOpen] = useState(false)
	const [selectedColumns, setSelectedColumns] = useState(hiddenColumns)
	const checkbox = useRef<HTMLInputElement>(null)
	const contactIds = contacts.map(contact => contact.id)
	const fetcher = useFetcher<typeof contactsAction>({
		key: TOGGLE_COLUMN_INTENT,
	})

	const handleOnClick = useCallback(
		(event: Event) => {
			event.preventDefault()
			const element = event.target as HTMLButtonElement
			const value = element.dataset.value as string
			setSelectedColumns(prev => {
				if (prev.includes(value)) {
					const index = prev.indexOf(value)
					prev.splice(index, 1)
				} else {
					prev.push(value)
				}
				return prev
			})

			fetcher.submit(
				{
					columns: selectedColumns,
					intent: TOGGLE_COLUMN_INTENT,
				},
				{
					method: 'POST',
					encType: 'application/json',
					action: '/contacts',
				},
			)
		},
		[fetcher, selectedColumns],
	)

	useEffect(() => {
		console.log(selectedColumns)
	}, [selectedColumns])

	function toggleAll() {
		const newIds = computeNewIds({
			checked,
			indeterminate,
			selectedIds: selectedContactIds,
			ids: contactIds,
		})
		setSelectedContactIds(newIds)

		setChecked(!checked && !indeterminate)
		setIndeterminate(false)
	}

	useEffect(() => {
		if (!checkbox.current) return

		const isIndeterminate =
			selectedContactIds.length > 0 &&
			selectedContactIds.length < contacts.length
		setChecked(diff(contactIds, [...selectedContactIds])?.length === 0)
		setIndeterminate(isIndeterminate)
		checkbox.current.indeterminate = isIndeterminate
	}, [contactIds, contacts, contacts.length, selectedContactIds])

	return (
		<>
			<div className="lg:flex lg:items-center justify-between my-2 gap-10 md:space-y-3 lg:space-y-0">
				<div className="flex flex-col md:flex-row items-start md:items-center grow gap-3">
					<div className="md:max-w-sm lg:max-w-md xl:max-w-lg w-full md:w-auto grow">
						<SearchForm />
					</div>

					<ContactsBulkActions selectedContactIds={selectedContactIds} />
				</div>
				<div className="mt-4 md:mt-0 flex gap-3 shrink-0 justify-end">
					{actions.length > 0 ? (
						<DropdownMenu>
							<DropdownMenuTrigger
								className={cn(buttonVariants({variant: 'default'}), 'gap-3')}
							>
								<span>More</span> <ArrowDown01Icon className="size-3" />
							</DropdownMenuTrigger>
							<DropdownMenuContent>
								{actions.map((action, index) => (
									<DropdownMenuItem
										key={action.id}
										asChild
										className="cursor-pointer"
									>
										{match(action)
											.with({type: 'link'}, ({to, text, id}) => (
												<Link to={to}>{text}</Link>
											))
											.with({type: 'button'}, ({text, onClick, id}) => (
												<button type="button" onClick={onClick}>
													{text}
												</button>
											))
											.exhaustive()}
									</DropdownMenuItem>
								))}
							</DropdownMenuContent>
						</DropdownMenu>
					) : null}
					<DropdownMenu>
						<DropdownMenuTrigger
							className={cn(
								buttonVariants({variant: 'outline'}),
								'gap-3 hidden md:flex',
							)}
						>
							<FilterHorizontalIcon className="size-4" aria-hidden="true" />
							View
						</DropdownMenuTrigger>

						<DropdownMenuContent align="end">
							<DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
							<DropdownMenuSeparator />
							{columns.map(column => (
								<DropdownMenuItem
									asChild
									key={column}
									className="justify-between w-full gap-3"
									onSelect={handleOnClick}
								>
									<button type="button" data-value={column}>
										{capitalCase(column)}
										{hiddenColumns.includes(column) ? (
											<ViewOffIcon className="size-4" />
										) : (
											<ViewIcon className="size-4 text-primary" />
										)}
									</button>
								</DropdownMenuItem>
							))}
						</DropdownMenuContent>
					</DropdownMenu>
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
												<AddCircleIcon className="size-5" />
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
											selectedContactIds={selectedContactIds}
											setSelectedContactIds={setSelectedContactIds}
										/>
									))}
								</TableBody>
							</Table>
						</div>
					</div>
					<div className="flex items-center justify-between w-full py-8">
						<span className="shrink-0">
							{selectedContactIds.length > 0
								? `${selectedContactIds.length} contact${selectedContactIds.length === 1 ? '' : 's'} selected`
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
