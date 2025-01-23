import {FilterHorizontalIcon, ViewIcon, ViewOffIcon} from '@hugeicons/react'
import {type CustomField} from '@prisma/client'
import {Await, useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {Suspense, useCallback, useState} from 'react'
import {
	TOGGLE_COLUMN_INTENT,
	type action as contactsAction,
	type LoaderReturnType,
} from '~/routes/contacts'
import {cn} from '~/utils/misc'
import {ContactsBulkActions} from './contacts_bulk_actions'
import {ContactsTable} from './contacts_table'
import {CustomFieldFormDialog} from './custom_field_form_dialog'
import {SearchForm} from './search_form'
import {buttonVariants} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {Skeleton} from './ui/skeleton'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from './ui/table'

export const CONTACT_IDS_KEY = 'ids[]'

export type Action =
	| {type: 'link'; to: string; text: string; id: string}
	| {
			type: 'button'
			text: string
			id: string
			onClick?: React.MouseEventHandler<HTMLButtonElement>
	  }

export function Contacts({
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
	contacts: LoaderReturnType['contacts']
	pagination: {
		totalPages: number
		currentPage: number
	}
	visibleCustomFields: Array<
		Pick<CustomField, 'id' | 'name' | 'label' | 'datatype'>
	>
	children?: React.ReactNode
	actions: Action[]
}) {
	const [selectedContactIds, setSelectedContactIds] = useState<string[]>([])
	const [customFieldDialogOpen, setCustomFieldDialogOpen] = useState(false)
	const [selectedColumns, setSelectedColumns] = useState(hiddenColumns)
	const fetcher = useFetcher<typeof contactsAction>({
		key: TOGGLE_COLUMN_INTENT,
	})

	const [columnTogglesLocked, setColumnTogglesLocked] = useState(false)
	async function lockColumnToggles() {
		setColumnTogglesLocked(true)
		await new Promise(resolve => setTimeout(resolve, 250))
		setColumnTogglesLocked(false)
	}

	const handleOnClick = useCallback(
		(event: Event) => {
			event.preventDefault()
			if (!columnTogglesLocked && fetcher.state === 'idle') {
				lockColumnToggles()
				const element = event.target as HTMLButtonElement
				const value = element.dataset.value as string
				const newSelectedColumns = [...selectedColumns]
				if (newSelectedColumns.includes(value)) {
					const index = newSelectedColumns.indexOf(value)
					newSelectedColumns.splice(index, 1)
				} else {
					newSelectedColumns.push(value)
				}
				setSelectedColumns(newSelectedColumns)
				fetcher.submit(
					{
						columns: selectedColumns,
						intent: TOGGLE_COLUMN_INTENT,
					},
					{
						method: 'POST',
						encType: 'application/json',
						action: '/contacts?index',
					},
				)
			}
		},
		[columnTogglesLocked, fetcher, selectedColumns],
	)

	return (
		<>
			<div className="lg:flex lg:items-center justify-between my-2 gap-10 space-y-3 lg:space-y-0">
				<div className="flex flex-col lg:flex-row items-start lg:items-center grow gap-3">
					<div className="lg:max-w-md xl:max-w-lg w-full lg:w-auto grow shrink-0">
						<SearchForm />
					</div>

					<ContactsBulkActions
						selectedContactIds={selectedContactIds}
						actions={actions}
					/>
				</div>
				<div className="mt-4 lg:mt-0 flex gap-3 shrink-0 justify-end">
					<DropdownMenu>
						<DropdownMenuTrigger
							className={cn(
								buttonVariants({variant: 'default'}),
								'gap-3 hidden md:flex',
							)}
						>
							<FilterHorizontalIcon className="size-4" aria-hidden="true" />
							View
						</DropdownMenuTrigger>

						<DropdownMenuContent
							align="end"
							className="max-h-96 overflow-y-auto max-w-xs"
						>
							<DropdownMenuLabel>Toggle column visibility</DropdownMenuLabel>
							<p className="text-xs px-2">
								Control which columns appear on the table
							</p>
							<DropdownMenuSeparator />
							{columns.map(column => (
								<DropdownMenuItem
									asChild
									key={column}
									disabled={columnTogglesLocked || fetcher.state !== 'idle'}
									className="flex items-center gap-x-3 w-full gap-3"
									onSelect={handleOnClick}
								>
									<button type="button" data-value={column}>
										{hiddenColumns.includes(column) ? (
											<ViewOffIcon className="size-4" />
										) : (
											<ViewIcon className="size-4 text-primary" />
										)}
										{capitalCase(column)}
									</button>
								</DropdownMenuItem>
							))}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>
			<Suspense
				fallback={
					<div className="mt-8 relative flex flex-col">
						<div className="flow-root">
							<div className="inline-block min-w-full align-middle table-wrapper">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead colSpan={visibleColumns.length}>
												<Skeleton className="h-16 w-full" />
											</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{Array.from({
											length: visibleColumns.length,
										}).map((_, index) => (
											<TableRow key={index}>
												{Array.from({
													length: visibleColumns.length,
												}).map((_, index) => (
													<TableCell key={index}>
														<Skeleton className="h-9 w-full" />
													</TableCell>
												))}
											</TableRow>
										))}
									</TableBody>
								</Table>
							</div>
						</div>
					</div>
				}
			>
				<Await resolve={contacts}>
					{contacts => (
						<ContactsTable
							visibleColumns={visibleColumns}
							hiddenColumns={hiddenColumns}
							contacts={contacts}
							pagination={pagination}
							visibleCustomFields={visibleCustomFields}
							setCustomFieldDialogOpen={setCustomFieldDialogOpen}
							selectedContactIds={selectedContactIds}
							setSelectedContactIds={setSelectedContactIds}
						>
							{children}
						</ContactsTable>
					)}
				</Await>
			</Suspense>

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
