import {DashboardSquare01Icon} from '@hugeicons/react'
import {
	getSortedRowModel,
	type ColumnDef,
	type PaginationState,
	type RowSelectionState,
} from '@tanstack/react-table'
import type {
	CrmContact,
	CrmEmail,
	CrmTelephone,
} from '@unified-api/typescript-sdk/sdk/models/shared'
import {ArrowLeft, ArrowRight, Loader2} from 'lucide-react'
import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react'
import {Link, useFetcher, useLoaderData, useParams} from 'react-router'
import {toast} from 'sonner'
import {
	CellHeaderSortable,
	CellRowWithTooltip,
	DataTable,
} from '~/components/data_table'
import {Badge} from '~/components/ui/badge'
import {Button, buttonVariants} from '~/components/ui/button'
import {Checkbox} from '~/components/ui/checkbox'
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {Input} from '~/components/ui/input'
import {MenubarItem} from '~/components/ui/menubar'
import type {loader as guestList} from '~/routes/api+/events+/$id+/guests+/list'
import type {action} from '~/routes/api+/oauth+/contact'
import type {loader as listUnifiedModules} from '~/routes/api+/oauth+/list.($module)'
import type {loader as loaderGuestRoute} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc/misc'

function encodeQueryParams(queryParams?: Record<string, string>) {
	return queryParams ? new URLSearchParams(queryParams).toString() : ''
}

export function ImportContactFromCrm() {
	const {connections, eventId} = useLoaderData<typeof loaderGuestRoute>()
	const fetcherDataTable = useFetcher<typeof listUnifiedModules>()
	const fetcherGuestList = useFetcher<typeof guestList>()
	const fetcherCRMcontact = useFetcher<typeof action>()
	const {id} = useParams()

	const queryParamsApi = useRef<PaginationState>({
		pageSize: 12,
		pageIndex: 0,
	})

	const [search, setSearch] = useState<string>('')
	const [isDialogOpen, setIsDialogOpen] = useState(false)
	const [rowSelected, setRowSelected] = useState<RowSelectionState>({})
	const [paginationFilter, setPaginationFilter] = useState<PaginationState>({
		...queryParamsApi.current,
	})
	const [pagination, setPagination] = useState<PaginationState>({
		...queryParamsApi.current,
	})

	const isDataFetching = useMemo(
		() => fetcherDataTable.state !== 'idle',
		[fetcherDataTable],
	)
	const isBtnGoBackDisabled = useMemo(() => {
		if (search.length) {
			return !paginationFilter.pageIndex
		}

		return !pagination.pageIndex
	}, [pagination, paginationFilter, search])
	const isBtnNextDisabled = useMemo(() => {
		if (
			fetcherDataTable.data?.status === 'error' ||
			!fetcherDataTable.data?.list
		)
			return true

		if (search.length) {
			return fetcherDataTable.data?.list.length < paginationFilter.pageSize
		}

		return fetcherDataTable.data?.list.length < pagination.pageSize
	}, [pagination, paginationFilter, search, fetcherDataTable])
	const isBtnImportDisabled = useMemo(
		() =>
			!Object.keys(rowSelected).length ||
			fetcherCRMcontact.state !== 'idle' ||
			fetcherDataTable.data?.status === 'error',
		// eslint-disable-next-line
		[rowSelected, fetcherCRMcontact],
	)
	const columns = useMemo<ColumnDef<CrmContact>[]>(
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
							if (
								fetcherDataTable.data?.status === 'error' ||
								fetcherGuestList.data?.status === 'error'
							)
								return
							if (!fetcherDataTable.data?.list || !fetcherGuestList.data?.list)
								return

							const newRowSelected = fetcherDataTable.data?.list?.reduce(
								(prev, next, index) => {
									const isRowInGuest =
										fetcherGuestList.data?.status === 'success' &&
										fetcherGuestList.data?.list.some(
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
								if (
									!fetcherDataTable.data?.list ||
									!fetcherGuestList.data?.list
								)
									return
								const rowsSelectionnablesLength =
									pagination.pageSize -
									fetcherDataTable.data?.list?.reduce(
										(prev, next) =>
											fetcherGuestList.data?.status === 'success' &&
											fetcherGuestList.data?.list?.findIndex(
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
					if (
						fetcherGuestList.data?.status === 'error' ||
						!fetcherGuestList.data?.list
					)
						return

					const isAlreadyImported = fetcherGuestList.data?.list.some(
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
				maxSize: 40,
				meta: {
					isDraggable: false,
					align: 'left',
				},
			},
			{
				id: 'status',
				enableSorting: true,
				accessorFn: row =>
					fetcherGuestList.data?.status === 'success' &&
					fetcherGuestList.data?.list.some(
						guest => row.id === guest.contact.crmId,
					),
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
				meta: {
					isDraggable: false,
				},
			},
			{
				accessorKey: 'name',
				enableSorting: true,
				sortingFn: 'text',
				header: ({column}) => (
					<CellHeaderSortable column={column} title={column.id} />
				),
				cell: ({getValue}) => getValue(),
				meta: {
					isDraggable: false,
				},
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
				meta: {
					isDraggable: false,
				},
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
				meta: {
					isDraggable: false,
				},
			},
		],
		// eslint-disable-next-line
		[fetcherGuestList, fetcherDataTable, rowSelected],
	)

	const onDialogUpdate = (value: boolean) => {
		setIsDialogOpen(value)
		setPagination({pageSize: pagination.pageSize, pageIndex: 0})
	}
	const onSelect = (evt: Event) => {
		evt.preventDefault()
		setIsDialogOpen(true)
		fetcherDataTable.load(
			`/api/oauth/list/contact?${encodeQueryParams({limit: pagination.pageSize.toString()})}`,
		)
	}
	const onSubmitImport = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		if (
			fetcherDataTable.data?.status === 'error' ||
			!fetcherDataTable.data?.list
		)
			return

		const list = fetcherDataTable.data?.list as CrmContact[]
		const crmData = Object.keys(rowSelected).map(index => {
			const indexNumber = parseInt(index)

			return {
				...(list[indexNumber]?.emails?.length &&
					list[indexNumber]?.emails[0]?.email && {
						email: list[indexNumber]?.emails[0]?.email,
					}),
				firstName: list[indexNumber]?.name?.split(' ')[0],
				lastName: list[indexNumber]?.name?.split(' ')[1],
				crmId: list[indexNumber]?.id,
				crmProvider: connections?.providerName,
				crmModule: 'contact',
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
		setRowSelected({})
	}
	const onClickPrevious = () => {
		if (search.length) {
			setPaginationFilter({
				...paginationFilter,
				pageIndex: (paginationFilter.pageIndex -= 1),
			})
			return
		}

		setPagination({...pagination, pageIndex: (pagination.pageIndex -= 1)})
	}
	const onClickNext = () => {
		if (search.length) {
			setPaginationFilter({
				...paginationFilter,
				pageIndex: (paginationFilter.pageIndex += 1),
			})
			return
		}

		setPagination({...pagination, pageIndex: (pagination.pageIndex += 1)})
	}

	useEffect(() => {
		const hasDataTableError =
			fetcherDataTable.data?.status === 'error' &&
			fetcherDataTable.state === 'idle'

		if (hasDataTableError) {
			if (fetcherDataTable.data?.code === 404) {
				toast.error('Your CRM account got disconnected, Please re-authenticate')
				setIsDialogOpen(false)
				return
			}

			toast.error(
				'Something went wrong while fetching data from your CRM. Please try again or contact us',
			)
		}
	}, [fetcherDataTable, connections])

	useEffect(() => {
		if (!isDialogOpen) return

		const queryParams = encodeQueryParams({
			limit: search.length
				? paginationFilter.pageSize.toString()
				: pagination.pageSize.toString(),
			offset: search.length
				? (paginationFilter.pageSize * paginationFilter.pageIndex).toString()
				: (pagination.pageIndex * pagination.pageSize).toString(),
			...(search.length && {query: search}),
		})

		fetcherDataTable.load(`/api/oauth/list/contact?${queryParams}`)
		setRowSelected({})
		// eslint-disable-next-line
	}, [pagination, paginationFilter])

	useEffect(() => {
		if (!search.length) {
			const queryParams = encodeQueryParams({
				limit: pagination.pageSize.toString(),
				offset: (pagination.pageIndex * pagination.pageSize).toString(),
			})
			fetcherDataTable.load(`/api/oauth/list/contact?${queryParams}`)
			return
		}

		const handler = setTimeout(async () => {
			const queryParams = encodeQueryParams({
				limit: paginationFilter.pageSize.toString(),
				offset: (
					paginationFilter.pageSize * paginationFilter.pageIndex
				).toString(),
				query: search,
			})

			fetcherDataTable.load(`/api/oauth/list/contact?${queryParams}`)
		}, 300)

		return () => clearTimeout(handler)
		// eslint-disable-next-line
	}, [search])

	useEffect(() => {
		fetcherGuestList.load(`/api/events/${id}/guests/list`)
		// eslint-disable-next-line
	}, [])

	return (
		<>
			<Dialog open={isDialogOpen} onOpenChange={onDialogUpdate}>
				<DialogContent className="data-[state=open]:max-w-6xl">
					<DialogHeader>
						<DialogTitle>
							Import Contact from {connections?.providerName}
						</DialogTitle>
					</DialogHeader>
					<div className="max-w-[33.33%] mt-4">
						<Input
							type="text"
							placeholder="Search contact"
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
					</div>
					<DataTable
						data={
							fetcherDataTable.data?.status === 'success'
								? (fetcherDataTable.data.list as CrmContact[])
								: []
						}
						columns={columns}
						isFetching={fetcherDataTable.state !== 'idle'}
						manualPagination={true}
						meta={{rowHeight: 'auto'}}
						state={{rowSelection: rowSelected}}
						getSortedRowModel={getSortedRowModel()}
						onRowSelectionChange={setRowSelected}
					/>
					{fetcherDataTable.data?.status === 'success' &&
					fetcherDataTable.data.list ? (
						<div className="flex items-center justify-end space-x-2 py-">
							<Button
								disabled={isBtnGoBackDisabled || isDataFetching}
								variant="ghost"
								size="sm"
								className="flex justify-between items-center"
								onClick={onClickPrevious}
							>
								{isDataFetching ? (
									<Loader2 className="w-4 h-4 animate-spin" />
								) : (
									<ArrowLeft className="w-4 h-4" />
								)}
								Previous
							</Button>
							<Button
								disabled={isBtnNextDisabled || isDataFetching}
								variant="ghost"
								size="sm"
								className="flex justify-between items-center"
								onClick={onClickNext}
							>
								Next
								{isDataFetching ? (
									<Loader2 className="w-4 h-4 animate-spin" />
								) : (
									<ArrowRight className="w-4 h-4" />
								)}
							</Button>
						</div>
					) : null}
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
			<MenubarItem onSelect={onSelect}>
				{!connections ? (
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
					<span>Import contacts from CRM</span>
				)}
			</MenubarItem>
		</>
	)
}
