import {ConfirmDeleteDialog} from '@/components/confirm_delete_dialog'
import {CellHeaderSortable, DataTable} from '@/components/data_table'
import PenIcon from '@/components/icons/pen-icon'
import {Avatar, AvatarFallback} from '@/components/ui/avatar'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {Checkbox} from '@/components/ui/checkbox'
import {type action} from '@/routes/api+/events+/$id+/guests+/column'
import {
	TabsSchema,
	type loader as guestsLoader,
} from '@/routes/events+/$id+/guests'
import {mergeSearchParams} from '@/utils/web-http/web'
import {
	AlertCircleIcon,
	ArrowExpandIcon,
	CancelCircleIcon,
	CheckmarkCircle01Icon,
	Clock01Icon,
	UserMinus01Icon,
} from '@hugeicons/react'
import {
	type Guest,
	type Payment,
	type Prisma,
	ReviewStatus,
} from '@prisma/client'
import {
	ColumnDef,
	type ColumnOrderState,
	type ColumnPinningState,
	type IdentifiedColumnDef,
	type RowSelectionState,
	type VisibilityState,
	createColumnHelper,
	getSortedRowModel,
} from '@tanstack/react-table'
import {useQueryState} from 'nuqs'
import {useCallback, useEffect, useMemo, useState} from 'react'
import {
	Link,
	useFetcher,
	useLoaderData,
	useParams,
	useSearchParams,
} from 'react-router'
import {useSidebar} from '~/app/components/ui/sidebar'

type Row = Guest & {
	contact: Prisma.ContactGetPayload<{include: {contactCustomFields: true}}>
	payments: Payment[]
}

function createCell(
	accessorKey: keyof Row | ((row: Row) => string),
	id: string,
	ops?: IdentifiedColumnDef<Row>,
) {
	const columnHelper = createColumnHelper<Row>()
	return columnHelper.accessor(accessorKey, {
		id,
		enableResizing: true,
		enableHiding: true,
		enableSorting: true,
		minSize: 250,
		sortingFn: 'textCaseSensitive',
		header: ({column}) => (
			<CellHeaderSortable
				column={column}
				title={camelCaseToHumanReadable(column.id)}
			/>
		),
		cell: ({getValue}) => getValue() ?? '-',
		...(ops && {...ops}),
	})
}

function findKeyValue(
	obj: {[key: string]: unknown},
	targetKey: string,
	excludeKeys: string[] = [],
): any | null {
	for (const key in obj) {
		if (Object.prototype.hasOwnProperty.call(obj, key)) {
			if (key === targetKey) {
				return obj[key]
			}

			if (
				typeof obj[key] === 'object' &&
				obj[key] !== null &&
				!excludeKeys.includes(key)
			) {
				const result = findKeyValue(
					obj[key] as {[key: string]: unknown},
					targetKey,
					excludeKeys,
				)
				if (result !== null) {
					return result
				}
			}
		}
	}
	return null
}

function camelCaseToHumanReadable(camelCaseString: string) {
	const humanReadableString = camelCaseString
		.replace(/([A-Z])/g, ' $1')
		.toLowerCase()
	return (
		humanReadableString.charAt(0).toUpperCase() + humanReadableString.slice(1)
	)
}

export function GuestsTable({
	setSelectedGuestIds,
}: {
	setSelectedGuestIds: React.Dispatch<React.SetStateAction<string[]>>
}) {
	const {widths, state} = useSidebar()
	const maxWidthOffset = state === 'expanded' ? widths.default : widths.icon
	const {event, guests, guestListFieldInfos, isPaidEvent} =
		useLoaderData<typeof guestsLoader>()
	const fetcherSetColumnOrderEvent = useFetcher<typeof action>()
	const {id} = useParams()

	const [open, setOpen] = useState<boolean>(false)
	const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
	const [columnOrder, setColumnOrder] = useState<ColumnOrderState>([
		'select',
		'avatar',
		...guestListFieldInfos.map(field => field.name),
		'actions',
	])
	const [columnPinning] = useState<ColumnPinningState>({
		left: [],
		right: ['actions'],
	})

	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [searchParams] = useSearchParams()

	const columns = useMemo(() => {
		return [
			createColumnHelper<Row>().display({
				id: 'select',
				header: ({table}) => (
					<Checkbox
						aria-label="select all"
						checked={
							table.getIsAllPageRowsSelected() ||
							(table.getIsSomePageRowsSelected() && 'indeterminate')
						}
						onCheckedChange={value => table.toggleAllPageRowsSelected(!!value)}
					/>
				),
				cell: ({row}) => (
					<Checkbox
						aria-label="select row"
						checked={row.getIsSelected()}
						onCheckedChange={value => row.toggleSelected(!!value)}
					/>
				),
				enableResizing: false,
				enableHiding: false,
				size: 49,
				maxSize: 49,
				meta: {
					isDraggable: false,
				},
			}),
			createCell(
				row =>
					`${row.contact.firstName[0]?.toUpperCase()}${row.contact.lastName[0]?.toUpperCase()}`,
				'avatar',
				{
					header: '',
					cell: ({getValue}) => (
						<div className="flex justify-center">
							<Avatar>
								<AvatarFallback>{getValue<string>()}</AvatarFallback>
							</Avatar>
						</div>
					),
					enableResizing: false,
					maxSize: 70,
					size: 70,
					meta: {
						isDraggable: false,
					},
				},
			),
			createCell('payments', 'payment', {
				cell: ({row}) => {
					if (!isPaidEvent) {
						return <Badge variant="default">free</Badge>
					}
					const isPaid = row.original.payments.length > 0
					return isPaid ? (
						<Badge variant="success">paid</Badge>
					) : (
						<Badge variant="warning">unpaid</Badge>
					)
				},
			}),
			...guestListFieldInfos
				.map(field => {
					const columnsToExclude = [
						'companyPosition',
						'birthdate',
						'photoUrl',
						'instagramHandle',
						'description',
						'tags',
					]

					if (columnsToExclude.includes(field.name)) return

					const cellAccessor = (row: Row) => {
						if (field.custom) {
							const item = row.contact.contactCustomFields.find(
								item => item.customFieldId === field.id,
							)

							if (item) {
								return (item.data as {value: unknown}).value
							}
						}

						switch (field.name) {
							case 'firstName':
							case 'lastName': {
								return findKeyValue(row, field.name, ['reviewedBy']) ?? null
							}
							case 'owner': {
								const owner = findKeyValue(row, field.name)
								if (owner) {
									return `${owner.firstName} ${owner.lastName}`
								}
								return null
							}
							case 'company': {
								const company = findKeyValue(row, field.name)
								return company ? company.name : null
							}
							default:
								return findKeyValue(row, field.name) ?? null
						}
					}

					return createCell(cellAccessor, field.name, {
						...(field.name === 'preferredCommunicationChannel' && {
							minSize: 350,
						}),
						...(field.name === 'établissementEtDépartement' && {minSize: 350}),
					})
				})
				.filter(item => item),
			createCell('rsvp', 'rsvp', {
				header: ({column}) => {
					return tab === TabsSchema.Values.rejected ? null : (
						<CellHeaderSortable
							column={column}
							title={column.id.toUpperCase()}
						/>
					)
				},
				cell: ({row, getValue}) => {
					const rsvpMapping = {
						PENDING: {
							Icon: Clock01Icon,
							badgeVariant: 'default',
						},
						YES: {
							Icon: CheckmarkCircle01Icon,
							badgeVariant: 'success',
						},
						MAYBE: {
							Icon: AlertCircleIcon,
							badgeVariant: 'warning',
						},
						NO: {
							Icon: CancelCircleIcon,
							badgeVariant: 'destructive',
						},
					} as const
					const {Icon, badgeVariant} = rsvpMapping[row.original.rsvp]

					return (
						<Badge variant={badgeVariant} className="gap-2">
							<Icon className="size-3" />
							{getValue<string>()}
						</Badge>
					)
				},
			}),
			createColumnHelper<Row>().display({
				id: 'actions',
				header: '',
				enableSorting: false,
				cell: ({row: {original}}) => (
					<div className="flex items-center justify-center gap-3 bg-white group-hover:bg-accent">
						<Link
							to={`/events/${original.eventId}/guests/${original.id}?${mergeSearchParams(searchParams, {detailsTab: event.waitlistEnabledAt! && original.reviewStatus === ReviewStatus.PENDING ? 'registration-review' : null}).toString()}`}
							prefetch="intent"
							preventScrollReset
						>
							<span className="sr-only">view guest details</span>
							<ArrowExpandIcon className="size-5" />
						</Link>
						<Link
							to={`/events/${original.eventId}/guests/${original.id}/edit?${searchParams.toString()}`}
							prefetch="intent"
							preventScrollReset
						>
							<PenIcon className="size-5" />
							<span className="sr-only">Edit guest</span>
						</Link>
						<Button
							type="button"
							variant="link"
							onClick={() => setOpen(true)}
							className="group size-5 items-center justify-center !p-0 text-destructive focus:outline-none"
						>
							<UserMinus01Icon className="h-full w-full group-hover:text-destructive" />
							<span className="sr-only">Remove guest</span>
						</Button>
						<ConfirmDeleteDialog
							id={original.id}
							open={open}
							setOpen={setOpen}
							title="Remove this guest?"
							description="Are you sure you want to remove this guest from the event? This action is permanent and cannot be undone."
							resource="guest"
							path={`/api/guests/${original.id}`}
						/>
					</div>
				),
				minSize: 150,
				size: 150,
				meta: {
					isDraggable: false,
					lastChild: true,
				},
			}),
		]
		// eslint-disable-next-line
	}, [open, guestListFieldInfos])

	const getRowId = useCallback((row: unknown) => (row as Guest).id, [])

	useEffect(() => {
		setSelectedGuestIds(Object.keys(rowSelection).map(key => key))
		// eslint-disable-next-line
	}, [rowSelection])

	useEffect(() => {
		setColumnVisibility(state =>
			guestListFieldInfos.reduce(
				(prev, next) => ({...prev, [next.name]: next.hidden ? false : true}),
				state,
			),
		)
	}, [guestListFieldInfos])

	useEffect(() => {
		const shouldExclude = new Set(['select', 'avatar', 'actions'])
		fetcherSetColumnOrderEvent.submit(
			{value: columnOrder.filter(item => !shouldExclude.has(item))},
			{method: 'POST', action: `/api/events/${id}/guests/column`},
		)
		// eslint-disable-next-line
	}, [columnOrder])

	return (
		<div className="flex grow">
			<DataTable
				isFetching={!guests}
				columns={columns as ColumnDef<Row>[]}
				data={guests}
				columnResizeMode="onChange"
				getSortedRowModel={getSortedRowModel()}
				getRowId={getRowId}
				state={{columnPinning, rowSelection, columnVisibility, columnOrder}}
				onRowSelectionChange={setRowSelection}
				onColumnOrderChange={setColumnOrder}
				className="w-px grow"
			/>
		</div>
	)
}
