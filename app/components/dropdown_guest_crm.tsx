import {UserAdd01Icon} from '@hugeicons/react'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {
	VisibilityState,
	type ColumnDef,
	type PaginationState,
	type RowSelectionState,
} from '@tanstack/react-table'
import {
	type CrmContact,
	type CrmLead,
	type MarketingMember,
} from '@unified-api/typescript-sdk/sdk/models/shared'
import {Loader2} from 'lucide-react'
import {
	FormEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react'
import {loader} from '~/routes/api+/oauth+/campaigns'
import {loader as loaderGuestRoute} from '~/routes/events+/$id+/guests'
import {Checkbox} from './checkbox'
import {CellHeaderSortable, CellRowWithTooltip, DataTable} from './data_table'
import {SALESFORCE_PROVIDER_NAME} from './provider_connection_form'
import {Badge} from './ui/badge'
import {Button} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from './ui/dialog'
import {
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarSub,
	MenubarSubContent,
	MenubarSubTrigger,
	MenubarTrigger,
} from './ui/menubar'

function encodeQueryParams(queryParams?: Record<string, unknown>) {
	return queryParams ? new URLSearchParams(queryParams).toString() : ''
}

export function DropdownGuestCrm() {
	const {connections, guests, eventId} =
		useLoaderData<typeof loaderGuestRoute>()
	const fetcherCampaigns = useFetcher<typeof loader>()
	const fetcherDataTable = useFetcher<typeof loader>()
	const fetcherCRMcontact = useFetcher()

	const [isDialogOpen, setIsDialogOpen] = useState(false)
	const [rowSelected, setRowSelected] = useState<RowSelectionState>({})
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
	const [pagination, setPagination] = useState<PaginationState>({
		pageSize: 12,
		pageIndex: 0,
	})

	const dropdownContentActive = useRef<{
		index: number
		queryParams: Record<string, unknown> | undefined
	} | null>(null)

	const isLoading = useMemo(
		() => fetcherCampaigns.state !== 'idle',
		[fetcherCampaigns],
	)
	const isBtnImportDisabled = useMemo(
		() =>
			!Object.keys(rowSelected).length || fetcherCRMcontact.state !== 'idle',
		[rowSelected, fetcherCRMcontact],
	)
	const columns = useMemo<ColumnDef<MarketingMember | CrmLead | CrmContact>[]>(
		() => [
			{
				id: 'select',
				header: ({table}) => (
					<Checkbox
						checked={
							table.getIsAllPageRowsSelected() ||
							(table.getIsSomePageRowsSelected() && 'indeterminate')
						}
						onCheckedChange={() => {
							const newRowSelected = fetcherDataTable.data.reduce(
								(prev, next, index) => {
									const isRowInGuest = guests.some(
										guest => guest.contact.crmId === next.id,
									)

									if (isRowInGuest === false) {
										prev[index] = true
									}

									return prev
								},
								{},
							)
							if (table.getIsAllPageRowsSelected()) {
								table.toggleAllPageRowsSelected(false)
							} else if (table.getIsSomePageRowsSelected()) {
								const rowsSelectionnablesLength =
									pagination.pageSize -
									fetcherDataTable.data.reduce(
										(prev, next) =>
											guests.findIndex(
												guest => guest.contact.crmId === next.id,
											) !== -1
												? (prev += 1)
												: prev,
										0,
									)
								if (
									rowsSelectionnablesLength === Object.keys(rowSelected).length
								) {
									table.toggleAllPageRowsSelected(false)
									return
								}
								table.setRowSelection(newRowSelected)
							} else {
								table.setRowSelection(newRowSelected)
							}
						}}
						aria-label="Select all"
					/>
				),
				cell: ({row}) => {
					const isAlreadyImported = guests.some(
						guest => row.original.id === guest.contact.crmId,
					)
					return (
						<Checkbox
							disabled={isAlreadyImported}
							checked={row.getIsSelected()}
							onCheckedChange={value => row.toggleSelected(!!value)}
							aria-label="Select row"
						/>
					)
				},
				enableHiding: false,
				enableSorting: false,
			},
			{
				id: 'status',
				enableSorting: true,
				accessorFn: row => guests.some(guest => row.id === guest.contact.crmId),
				sortingFn: 'basic',
				enableHiding: false,
				enablePinning: false,
				header: ({column}) => (
					<CellHeaderSortable column={column} title="Status" />
				),
				cell: ({getValue}) => (
					<Badge variant={getValue() ? 'success' : 'secondary'}>
						{getValue() ? 'Added' : 'Not added'}
					</Badge>
				),
			},
			{
				accessorKey: 'name',
				enableSorting: true,
				sortingFn: 'text',
				header: ({column}) => (
					<CellHeaderSortable column={column} title={column.id} />
				),
				cell: ({getValue}) => getValue(),
			},
			{
				id: 'emails',
				accessorFn: row => row.emails,
				header: ({column}) => <div className="capitalize">{column.id}</div>,
				cell: ({getValue}) => (
					<CellRowWithTooltip
						values={getValue().map(mailList => mailList.email)}
					/>
				),
			},
			{
				accessorKey: 'telephones',
				accessorFn: row => row.telephones || [],
				header: ({column}) => <div className="capitalize">{column.id}</div>,
				cell: ({getValue}) => (
					<CellRowWithTooltip
						values={getValue().map(phoneList => phoneList.telephone)}
					/>
				),
			},
		],
		[guests, fetcherDataTable, rowSelected],
	)

	const dropdownContent = useMemo(
		() => [
			{
				value: 'Campaigns',
				childs: Array.isArray(fetcherCampaigns.data)
					? fetcherCampaigns.data
					: [],
				unifiedModule: 'member',
			},
			{
				value: 'Contacts',
				unifiedModule: 'contact',
			},
			{
				value: 'Candidate',
				unifiedModule: 'candidate',
				disabled: connections?.providerName === SALESFORCE_PROVIDER_NAME,
			},
			{
				value: 'Leads',
				unifiedModule: 'lead',
			},
		],
		[fetcherCampaigns, connections],
	)

	const onSelect = useCallback(
		(index: number, queryParams?: Record<string, unknown>) => {
			setColumnVisibility({
				telephones:
					dropdownContent[index].unifiedModule === 'member' ? false : true,
			})
			setIsDialogOpen(true)
			dropdownContentActive.current = {index, queryParams}
			fetcherDataTable.load(
				`/api/oauth/list/${dropdownContent[index].unifiedModule}?${encodeQueryParams(queryParams)}`,
			)
		},
		[dropdownContent],
	)
	const onDialogUpdate = (value: boolean) => {
		setIsDialogOpen(value)
		setPagination({pageSize: pagination.pageSize, pageIndex: 0})
		dropdownContentActive.current = null
	}
	const onSubmitImport = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		fetcherCRMcontact.submit(
			{
				crmData: Object.keys(rowSelected).map(index => ({
					email: fetcherDataTable.data[index].emails[0].email,
					firstName: fetcherDataTable.data[index].name.split(' ')[0],
					lastName: fetcherDataTable.data[index].name.split(' ')[1],
					crmId: fetcherDataTable.data[index].id,
					crmProvider: connections?.providerName,
				})),
				eventId,
				connections,
			},
			{
				method: 'POST',
				encType: 'application/json',
				action: '/api/oauth/contact',
			},
		)
	}

	useEffect(() => {
		fetcherCampaigns.load('/api/oauth/list')
	}, [])

	useEffect(() => {
		if (!isDialogOpen || !dropdownContentActive.current) return

		const offset = pagination.pageSize * pagination.pageIndex
		const queryParams = dropdownContentActive.current.queryParams
			? encodeQueryParams({
					...dropdownContentActive.current.queryParams,
					offset,
				})
			: ''

		fetcherDataTable.load(
			`/api/oauth/list/${dropdownContent[dropdownContentActive.current.index].unifiedModule}?${queryParams}`,
		)
	}, [pagination])

	return (
		<>
			<Dialog open={isDialogOpen} onOpenChange={onDialogUpdate}>
				<DialogContent className="data-[state=open]:max-w-6xl">
					<DialogHeader>
						<DialogTitle>
							Import Contact from {connections?.providerName}
						</DialogTitle>
					</DialogHeader>
					<DataTable
						isFetching={fetcherDataTable.state !== 'idle'}
						onSubmited={fetcherCRMcontact.state !== 'idle'}
						columns={columns}
						data={fetcherDataTable.data || []}
						rowSelected={rowSelected}
						onRowSelectionChange={setRowSelected}
						columnVisibility={columnVisibility}
						pagination={pagination}
						onPaginationChange={setPagination}
					/>
					<DialogFooter className="flex justify-end items-center">
						<fetcherCRMcontact.Form
							method="POST"
							action="/api/oauth/contact"
							onSubmit={onSubmitImport}
						>
							<Button disabled={isBtnImportDisabled} type="submit">
								Import{' '}
								{fetcherCRMcontact.state !== 'idle' && (
									<Loader2 className="animate-spin size-4 ml-4" />
								)}
							</Button>
						</fetcherCRMcontact.Form>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			<MenubarMenu>
				<MenubarTrigger
					className={{'cursor-pointer': !isLoading, 'opacity-20': !connections}}
					disabled={isLoading || !connections}
				>
					<UserAdd01Icon className="size-4 mr-2" />{' '}
					<span>Add from CRM campaigns</span>{' '}
					{isLoading && connections && (
						<Loader2 className="animate-spin size-4 ml-4" />
					)}
				</MenubarTrigger>
				<MenubarContent>
					{dropdownContent.map((item, i) => {
						if (item.disabled) {
							return null
						} else if (item.childs) {
							return (
								<MenubarSub key={i}>
									<MenubarSubTrigger>{item.value}</MenubarSubTrigger>
									<MenubarSubContent>
										{item.childs.map((data, _) => (
											<MenubarItem
												key={_}
												onSelect={() => onSelect(i, {listId: data.id})}
											>
												{data.name}
											</MenubarItem>
										))}
									</MenubarSubContent>
								</MenubarSub>
							)
						} else {
							return (
								<MenubarItem
									key={i}
									onSelect={() => onSelect(i, {limit: pagination.pageSize})}
								>
									{item.value}
								</MenubarItem>
							)
						}
					})}
				</MenubarContent>
			</MenubarMenu>
		</>
	)
}
