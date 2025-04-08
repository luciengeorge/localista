import {useLoaderData} from '@remix-run/react'
import diff from 'arr-diff'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState, useMemo} from 'react'
import {
	AlertCircleIcon,
	CancelCircleIcon,
	CheckmarkCircle01Icon,
	Clock01Icon,
} from '@hugeicons/react'
import {
	TabsSchema,
	type loader as guestsLoader,
} from '~/routes/events+/$id+/guests'
import {computeNewIds} from '~/utils/misc/misc'
import {DataTable, CellHeaderSortable} from '~/components/data_table'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '../../../ui/table'
import {Badge} from '~/components/ui/badge'
import {Checkbox} from '~/components/checkbox'
import {Avatar, AvatarFallback} from '~/components/ui/avatar'
import {GuestRow} from './guest-row'
import { ColumnDef, ColumnPinningState, getSortedRowModel } from '@tanstack/react-table'
import { Guest } from '@prisma/client'

export function NewGuestTable({
}: {}) {
	const {guests} = useLoaderData<typeof guestsLoader>()
	const [columnPinning, setColumnPinning] = useState<ColumnPinningState>({
		left: [],
		right: ['actions']
	})

	const columns = useMemo<ColumnDef<Guest>[]>(() => ([
		{
			id: 'select',
			header: ({table}) => <Checkbox aria-label="select all" checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}/>,
			cell: ({row}) => <Checkbox aria-label="select row" checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}/>,
			enableResizing: false,
			size: 49,
			maxSize: 49,
			meta: {
				isDraggable: false,
			},
		},
		{
			id: 'avatar',
			accessorFn: (row) => `${row.contact.firstName[0].toUpperCase()}${row.contact.lastName[0].toUpperCase()}`,
			header: null,
			cell: ({getValue}) => <div className="flex justify-center"><Avatar><AvatarFallback>{getValue<string>()}</AvatarFallback></Avatar></div>,
			enableResizing: false,
			maxSize: 70,
			size: 70,
			meta: {
				isDraggable: false,
			},
		},
		{
			id: 'rsvp',
			accessorKey: 'rsvp',
			enableSorting: true,
			sortingFn: 'textCaseSensitive',
			header: ({column}) => <CellHeaderSortable column={column} title={column.id.toUpperCase()}/>,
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

				return <Badge variant={badgeVariant} className="gap-2">
					<Icon className="size-3"/>
					{getValue<string>()}
				</Badge>
			},
			enableResizing: true,
			minSize: 150,
			size: 150,
		},
		{
			id: 'channel',
			accessorKey: 'channel',
			enableSorting: true,
			sortingFn: 'textCaseSensitive',
			header: ({column}) => <CellHeaderSortable column={column} title={column.id}/>,
			cell: ({getValue}) => getValue(),
			enableResizing: true,
			minSize: 150,
			size: 150,
		},
		{
			id: 'First name',
			accessorKey: 'contact.firstName',
			enableSorting: true,
			sortingFn: 'textCaseSensitive',
			header: ({column}) => <CellHeaderSortable column={column} title={column.id}/>,
			cell: ({getValue}) => getValue(),
			enableResizing: true,
			minSize: 150,
			size: 150,
		},
		{
			id: 'Last name',
			accessorKey: 'contact.lastName',
			enableSorting: true,
			sortingFn: 'textCaseSensitive',
			header: ({column}) => <CellHeaderSortable column={column} title={column.id}/>,
			cell: ({getValue}) => getValue(),
			enableResizing: true,
			minSize: 150,
			size: 150,
		},
		{
			id: 'email',
			accessorKey: 'contact.email',
			enableSorting: true,
			sortingFn: 'textCaseSensitive',
			header: ({column}) => <CellHeaderSortable column={column} title={column.id}/>,
			cell: ({getValue}) => getValue(),
			enableResizing: true,
			minSize: 150,
			size: 150,
		},
		{
			id: 'instagram',
			accessorKey: 'contact.instagramHandle',
			enableSorting: true,
			sortingFn: 'textCaseSensitive',
			header: ({column}) => <CellHeaderSortable column={column} title={column.id}/>,
			cell: ({getValue}) => getValue() ?? '-',
			enableResizing: true,
			minSize: 150,
			size: 150,
		},
		{
			id: 'phone',
			accessorKey: 'contact.phone',
			enableSorting: true,
			sortingFn: 'textCaseSensitive',
			header: ({column}) => <CellHeaderSortable column={column} title={column.id}/>,
			cell: ({getValue}) => getValue() ?? '-',
			enableResizing: true,
			minSize: 150,
			size: 150,
		},
		{
			id: 'actions',
			header: null,
			enableSorting: false,
			cell: 'Action',
			minSize: 150,
			size: 150,
			meta: {
				isDraggable: false,
			},
		},
	]), [])

	return <DataTable columns={columns} data={guests} columnResizeMode="onChange" getSortedRowModel={getSortedRowModel()} state={{columnPinning}}/>
}

export function GuestsTable({
	selectedGuestIds,
	setSelectedGuestIds,
}: {
	selectedGuestIds: string[]
	setSelectedGuestIds: React.Dispatch<React.SetStateAction<string[]>>
}) {
	const {event, guests} = useLoaderData<typeof guestsLoader>()
	const checkbox = useRef<HTMLInputElement>(null)
	const [checked, setChecked] = useState(false)
	const [indeterminate, setIndeterminate] = useState(false)
	const guestIds = guests.map(guest => guest.id)
	function toggleAll() {
		const newIds = computeNewIds({
			checked,
			indeterminate,
			selectedIds: selectedGuestIds,
			ids: guestIds,
		})
		setSelectedGuestIds(newIds)
		setChecked(!checked && !indeterminate)
		setIndeterminate(false)
	}
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})

	useEffect(() => {
		if (!checkbox.current) return

		const isIndeterminate =
			selectedGuestIds.length > 0 && selectedGuestIds.length < guests.length
		setChecked(
			diff(guestIds, [...selectedGuestIds])?.length === 0 && guests.length > 0,
		)
		setIndeterminate(isIndeterminate)
		checkbox.current.indeterminate = isIndeterminate
	}, [guestIds, guests.length, selectedGuestIds])

	useEffect(() => {
		const allSelectedInGuests = selectedGuestIds.every(id =>
			guests.some(guest => guest.id === id),
		)
		if (!allSelectedInGuests) {
			setSelectedGuestIds(prev => {
				return prev.filter(id => guests.some(guest => guest.id === id))
			})
		}
	}, [guests, selectedGuestIds, setSelectedGuestIds])
	return (
		<div className="flow-root">
			<div className="inline-block min-w-full align-middle table-wrapper h-full">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="th" scope="col">
								<label htmlFor="bulk-select" className="sr-only">
									Select all
								</label>
								<input
									id="bulk-select"
									type="checkbox"
									className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
									ref={checkbox}
									checked={checked}
									onChange={toggleAll}
								/>
							</TableHead>

							<TableHead className="th" scope="col">
								<span className="sr-only">Avatar</span>
							</TableHead>
							{tab === TabsSchema.Values.rejected ? null : (
								<TableHead className="th" scope="col">
									RSVP
								</TableHead>
							)}
							<TableHead className="th" scope="col">
								Channel
							</TableHead>
							<TableHead className="th" scope="col">
								First Name
							</TableHead>
							<TableHead className="th" scope="col">
								Last Name
							</TableHead>
							<TableHead className="th" scope="col">
								Email
							</TableHead>
							<TableHead className="th" scope="col">
								Instagram
							</TableHead>
							<TableHead className="th" scope="col">
								Phone
							</TableHead>

							<TableHead className="th" scope="col">
								<span className="sr-only">actions</span>
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{guests.map(guest => (
							<GuestRow
								key={guest.id}
								guest={guest}
								selectedGuestIds={selectedGuestIds}
								setSelectedGuestIds={setSelectedGuestIds}
								waitlistEnabled={!!event.waitlistEnabledAt}
							/>
						))}
					</TableBody>
				</Table>
			</div>
		</div>
	)
}
