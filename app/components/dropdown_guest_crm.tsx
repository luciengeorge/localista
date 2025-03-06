import {DashboardSquare01Icon, UserAdd01Icon} from '@hugeicons/react'
import {Link, useFetcher, useLoaderData} from '@remix-run/react'
import type {
	ColumnDef,
	PaginationState,
	RowSelectionState,
	VisibilityState,
} from '@tanstack/react-table'
import type {
	CrmContact,
	CrmEmail,
	CrmLead,
	CrmTelephone,
	MarketingList,
	MarketingMember,
} from '@unified-api/typescript-sdk/sdk/models/shared'
import {Loader2} from 'lucide-react'
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type FormEvent,
} from 'react'
import {toast} from 'sonner'
import {useIsMobile} from '~/hooks/use-mobile'
import type {action} from '~/routes/api+/oauth+/contact'
import type {loader as listUnifiedModules} from '~/routes/api+/oauth+/list.($module)'
import type {loader as loaderGuestRoute} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc'
import {Checkbox} from './checkbox'
import {CellHeaderSortable, CellRowWithTooltip, DataTable} from './data_table'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from './ui/dialog'
import {
	DropdownMenuItem,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
} from './ui/dropdown-menu'
import {
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarSub,
	MenubarSubContent,
	MenubarSubTrigger,
	MenubarTrigger,
} from './ui/menubar'

function encodeQueryParams(queryParams?: Record<string, string>) {
	return queryParams ? new URLSearchParams(queryParams).toString() : ''
}

export function DropdownGuestCrm() {
	const {connections, guests, eventId} =
		useLoaderData<typeof loaderGuestRoute>()
	const fetcherCampaigns = useFetcher<typeof listUnifiedModules>()
	const fetcherDataTable = useFetcher<typeof listUnifiedModules>()
	const fetcherCRMcontact = useFetcher<typeof action>()
	const isMobile = useIsMobile()
	const [isDialogOpen, setIsDialogOpen] = useState(false)
	const [fallbackHasConnection, setFallbackHasConnection] = useState(true)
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
	const unifiedModule = useRef<string | null>(null)

	const isLoading = useMemo(
		() => fetcherCampaigns.state !== 'idle',
		// eslint-disable-next-line
		[fetcherCampaigns],
	)
	const isBtnDisabled = useMemo(
		() =>
			isLoading || !connections || fetcherCampaigns.data?.status === 'error',
		[fetcherCampaigns, connections, isLoading],
	)
	const isBtnImportDisabled = useMemo(
		() =>
			!Object.keys(rowSelected).length ||
			fetcherCRMcontact.state !== 'idle' ||
			fetcherDataTable.data?.status === 'error',
		// eslint-disable-next-line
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
							if (fetcherDataTable.data?.status === 'error') return
							if (!fetcherDataTable.data?.list) return

							const newRowSelected = fetcherDataTable.data?.list?.reduce(
								(prev, next, index) => {
									const isRowInGuest = guests.some(
										guest => guest.contact.crmId === next.id,
									)

									if (isRowInGuest === false) {
										prev[index] = true
									}

									return prev
								},
								{} as RowSelectionState,
							)
							if (table.getIsAllPageRowsSelected()) {
								table.toggleAllPageRowsSelected(false)
							} else if (table.getIsSomePageRowsSelected()) {
								if (!fetcherDataTable.data?.list) return
								const rowsSelectionnablesLength =
									pagination.pageSize -
									fetcherDataTable.data?.list?.reduce(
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
						values={(getValue() as CrmEmail[]).map(mailList => {
							if (mailList.email) return mailList.email
							return ''
						})}
					/>
				),
			},
			{
				accessorKey: 'telephones',
				accessorFn: row => ('telephones' in row ? row.telephones : []),
				header: ({column}) => <div className="capitalize">{column.id}</div>,
				cell: ({getValue}) => (
					<CellRowWithTooltip
						values={(getValue() as CrmTelephone[]).map(
							phoneList => phoneList.telephone,
						)}
					/>
				),
			},
		],
		// eslint-disable-next-line
		[guests, fetcherDataTable, rowSelected],
	)

	const dropdownContent = useMemo(
		() => [
			{
				value: 'Campaigns',
				childs: Array.isArray(
					fetcherCampaigns.data?.status === 'success' &&
						fetcherCampaigns.data?.list,
				)
					? fetcherCampaigns.data?.status === 'success'
						? (fetcherCampaigns.data?.list as MarketingList[])
						: []
					: [],
				unifiedModule: 'member',
			},
			{
				value: 'Contacts',
				unifiedModule: 'contact',
			},
			{
				value: 'Leads',
				unifiedModule: 'lead',
			},
		],
		// eslint-disable-next-line
		[fetcherCampaigns, connections],
	)

	const onSelect = useCallback(
		(index: number, queryParams?: Record<string, string>) => {
			setColumnVisibility({
				telephones:
					dropdownContent[index].unifiedModule === 'member' ? false : true,
			})
			setIsDialogOpen(true)
			dropdownContentActive.current = {index, queryParams}
			unifiedModule.current = dropdownContent[index].unifiedModule
			fetcherDataTable.load(
				`/api/oauth/list/${dropdownContent[index].unifiedModule}?${encodeQueryParams(queryParams)}`,
			)
		},
		// eslint-disable-next-line
		[dropdownContent],
	)
	const onDialogUpdate = (value: boolean) => {
		setIsDialogOpen(value)
		setPagination({pageSize: pagination.pageSize, pageIndex: 0})
		dropdownContentActive.current = null
		unifiedModule.current = null
	}
	const onSubmitImport = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		if (fetcherDataTable.data?.status === 'error') return

		const list = fetcherDataTable.data?.list as
			| MarketingMember[]
			| CrmContact[]
			| CrmLead[]
		const crmData = Object.keys(rowSelected).map(index => {
			const indexNumber = parseInt(index)

			return {
				email:
					list[indexNumber].emails?.length && list[indexNumber].emails[0].email
						? list[indexNumber].emails[0].email
						: '',
				firstName: list[indexNumber].name?.split(' ')[0],
				lastName: list[indexNumber].name?.split(' ')[1],
				crmId: list[indexNumber].id,
				crmProvider: connections?.providerName,
				crmModule: unifiedModule.current,
			}
		})

		fetcherCRMcontact.submit(
			JSON.stringify({
				crmData,
				eventId,
				connections,
			}),
			{
				method: 'POST',
				encType: 'application/json',
				action: '/api/oauth/contact',
			},
		)
	}

	useEffect(() => {
		if (connections) {
			fetcherCampaigns.load('/api/oauth/list')
		}
		// eslint-disable-next-line
	}, [connections])

	useEffect(() => {
		const hasDataTableError =
			fetcherDataTable.data?.status === 'error' &&
			fetcherDataTable.state === 'idle'
		const hasCampaignsFetcherError =
			fetcherCampaigns.data?.status === 'error' &&
			fetcherCampaigns.state === 'idle'

		if (hasDataTableError || hasCampaignsFetcherError) {
			if (
				fetcherDataTable.data?.code === 404 ||
				fetcherCampaigns.data?.code === 404
			) {
				toast.error('Your CRM account got disconnected, Please re-authenticate')
				setIsDialogOpen(false)
				setFallbackHasConnection(false)
				return
			}

			toast.error(
				'Something went wrong while fetching data from your CRM. Please try again or contact us',
			)
		}
	}, [fetcherDataTable, fetcherCampaigns, connections])

	useEffect(() => {
		if (!isDialogOpen || !dropdownContentActive.current) return

		const offset = pagination.pageSize * pagination.pageIndex
		const queryParams = dropdownContentActive.current.queryParams
			? encodeQueryParams({
					...dropdownContentActive.current.queryParams,
					offset: offset.toString(),
				})
			: ''

		fetcherDataTable.load(
			`/api/oauth/list/${dropdownContent[dropdownContentActive.current.index].unifiedModule}?${queryParams}`,
		)
		// eslint-disable-next-line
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
						onSubmitted={fetcherCRMcontact.state !== 'idle'}
						columns={columns}
						data={
							Array.isArray(
								fetcherDataTable.data?.status === 'success' &&
									fetcherDataTable.data?.list,
							)
								? fetcherDataTable.data?.status === 'success'
									? (fetcherDataTable.data?.list as
											| MarketingMember[]
											| CrmLead[]
											| CrmContact[])
									: []
								: []
						}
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
			{isMobile ? (
				<DropdownMenuSub>
					{!connections || !fallbackHasConnection ? (
						<Button variant="link">
							<Link to={{pathname: '/settings/integrations'}}>
								Connect CRM account
							</Link>
						</Button>
					) : (
						<DropdownMenuSubTrigger
							className={`${!isLoading && 'cursor-pointer'} ${!connections && 'opacity-20'}`}
							disabled={isLoading || !connections}
						>
							<UserAdd01Icon className="size-4 mr-2" />
							<span>Add from CRM campaigns</span>
							{isLoading && connections ? (
								<Loader2 className="animate-spin size-4 ml-4" />
							) : null}
						</DropdownMenuSubTrigger>
					)}
					<DropdownMenuSubTrigger
						className={`${!isLoading && 'cursor-pointer'} ${!connections && 'opacity-20'}`}
						disabled={isLoading || !connections}
					>
						<UserAdd01Icon className="size-4 mr-2" />
						<span>Add from CRM</span>
						{isLoading && connections ? (
							<Loader2 className="animate-spin size-4 ml-4" />
						) : null}
					</DropdownMenuSubTrigger>
					<DropdownMenuSubContent>
						{dropdownContent.map((item, i) => {
							if (item.childs) {
								return (
									<DropdownMenuSub key={i}>
										<DropdownMenuSubTrigger>
											{item.value}
										</DropdownMenuSubTrigger>
										<DropdownMenuSubContent>
											{item.childs.map((data, _) => (
												<DropdownMenuItem
													key={_}
													onSelect={() =>
														onSelect(i, {
															listId: data.id || '',
															limit: pagination.pageSize.toString(),
														})
													}
												>
													{data.name}
												</DropdownMenuItem>
											))}
										</DropdownMenuSubContent>
									</DropdownMenuSub>
								)
							} else {
								return (
									<DropdownMenuItem
										key={i}
										onSelect={() =>
											onSelect(i, {limit: pagination.pageSize.toString()})
										}
									>
										{item.value}
									</DropdownMenuItem>
								)
							}
						})}
					</DropdownMenuSubContent>
				</DropdownMenuSub>
			) : (
				<MenubarMenu>
					{!connections || !fallbackHasConnection ? (
						<Link
							to={{pathname: '/settings/integrations'}}
							className={cn(
								buttonVariants({variant: 'link'}),
								'px-3 py-1 h-auto',
							)}
						>
							<DashboardSquare01Icon className="size-4" />
							Connect CRM account
						</Link>
					) : (
						<MenubarTrigger
							className={cn(
								isBtnDisabled && 'cursor-pointer',
								isBtnDisabled && 'opacity-20',
							)}
							disabled={
								isLoading ||
								!connections ||
								fetcherCampaigns.data?.status === 'error'
							}
						>
							<UserAdd01Icon className="size-4 mr-2" />{' '}
							<span>Add from CRM campaigns</span>{' '}
							{isLoading && connections ? (
								<Loader2 className="animate-spin size-4 ml-4" />
							) : null}
						</MenubarTrigger>
					)}
					<MenubarContent>
						{dropdownContent.map((item, i) => {
							if (item.childs) {
								return (
									<MenubarSub key={i}>
										<MenubarSubTrigger>{item.value}</MenubarSubTrigger>
										<MenubarSubContent>
											{item.childs.map((data, _) => (
												<MenubarItem
													key={_}
													onSelect={() =>
														onSelect(i, {
															listId: data.id || '',
															limit: pagination.pageSize.toString(),
														})
													}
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
										onSelect={() =>
											onSelect(i, {limit: pagination.pageSize.toString()})
										}
									>
										{item.value}
									</MenubarItem>
								)
							}
						})}
					</MenubarContent>
				</MenubarMenu>
			)}
		</>
	)
}
