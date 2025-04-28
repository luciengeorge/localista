import {
	AlertCircleIcon,
	ArrowExpandIcon,
	CancelCircleIcon,
	CheckmarkCircle01Icon,
	Clock01Icon,
	PencilEdit02Icon,
	UserMinus01Icon,
} from '@hugeicons/react'
import {
	type Contact,
	type Guest,
	type Payment,
	ReviewStatus,
} from '@prisma/client'
import {
	type ColumnDef,
	type ColumnPinningState,
	type RowSelectionState,
	createCell,
	getSortedRowModel,
} from '@tanstack/react-table'
import {useQueryState} from 'nuqs'
import {useCallback, useEffect, useMemo, useState} from 'react'
import {Link, useLoaderData, useSearchParams} from 'react-router'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {CellHeaderSortable, DataTable} from '~/components/data_table'
import {Avatar, AvatarFallback} from '~/components/ui/avatar'
import {Badge} from '~/components/ui/badge'
import {Button} from '~/components/ui/button'
import {Checkbox} from '~/components/ui/checkbox'
import {
	TabsSchema,
	type loader as guestsLoader,
} from '~/routes/events+/$id+/guests'
import { mergeSearchParams } from '~/utils/web-http/web'

type ColumnDefType = Guest & {contact: Contact} & {
	payments: Payment[]
}

function createCells(cellOps): ColumnDef<Guest & {contact: Contact}> {
	return {
		header: ({column}) => <CellHeaderSortable column={column} title={column.id.toUpperCase()} />,
		enableResizing: true,
		enableHiding: true,
		enableSorting: true,
		size: 150,
		maxSize: 150,
		...cellOps,
	}
}

export function GuestsTable({
	setSelectedGuestIds,
}: {
	setSelectedGuestIds: React.Dispatch<React.SetStateAction<string[]>>
}) {
	const {event, guests, guestListFieldInfos, isPaidEvent} = useLoaderData<typeof guestsLoader>()
	const [open, setOpen] = useState<boolean>(false)
	const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
	const [columnPinning] = useState<ColumnPinningState>({
		left: [],
		right: ['actions'],
	})
	console.log(guestListFieldInfos)

	const [tab] = useQueryState('tab', { defaultValue: TabsSchema.Values.invited })
	const [searchParams] = useSearchParams()

const columns = useMemo<ColumnDef<Guest & { contact: Contact }>[]>(() => [
    {
        id: 'select',
        header: ({ table }) => (
            <Checkbox
                aria-label="select all"
                checked={
                    table.getIsAllPageRowsSelected() ||
                    (table.getIsSomePageRowsSelected() && 'indeterminate')
                }
                onCheckedChange={value => table.toggleAllPageRowsSelected(!!value)}
            />
        ),
        cell: ({ row }) => (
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
    },
    {
        id: 'avatar',
        accessorFn: row =>
            `${row.contact.firstName[0]?.toUpperCase()}${row.contact.lastName[0]?.toUpperCase()}`,
        header: '',
        cell: ({ getValue }) => (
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
    {
        id: 'rsvp',
        accessorKey: 'rsvp',
        enableSorting: true,
        sortingFn: 'textCaseSensitive',
        header: ({ column }) => {
            return tab === TabsSchema.Values.rejected ? null : (
                <CellHeaderSortable column={column} title={column.id.toUpperCase()} />
            );
        },
        cell: ({ row, getValue }) => {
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
            } as const;
            const { Icon, badgeVariant } = rsvpMapping[row.original.rsvp];
						return (
							<Badge variant={badgeVariant} className="gap-2">
								<Icon className="size-3" />
								{getValue<string>()}
							</Badge>
						)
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
					header: ({ column }) => (
						<CellHeaderSortable column={column} title={column.id} />
					),
					cell: ({ getValue }) => getValue(),
					enableResizing: true,
					minSize: 150,
					size: 150,
				},
				{
					id: 'First name',
					accessorKey: 'contact.firstName',
					enableSorting: true,
					sortingFn: 'textCaseSensitive',
					header: ({ column }) => (
						<CellHeaderSortable column={column} title={column.id} />
					),
					cell: ({ getValue }) => getValue(),
					enableResizing: true,
					minSize: 150,
					size: 150,
				},
				{
					id: 'Last name',
					accessorKey: 'contact.lastName',
					enableSorting: true,
					sortingFn: 'textCaseSensitive',
					header: ({ column }) => (
						<CellHeaderSortable column={column} title={column.id} />
					),
					cell: ({ getValue }) => getValue(),
					enableResizing: true,
					minSize: 150,
					size: 150,
				},
				{
					id: 'email',
					accessorKey: 'contact.email',
					enableSorting: true,
					sortingFn: 'textCaseSensitive',
					header: ({ column }) => (
						<CellHeaderSortable column={column} title={column.id} />
					),
					cell: ({ getValue }) => getValue(),
					enableResizing: true,
					minSize: 150,
					size: 150,
				},
				{
					id: 'instagram',
					accessorKey: 'contact.instagramHandle',
					enableSorting: true,
					sortingFn: 'textCaseSensitive',
					header: ({ column }) => (
						<CellHeaderSortable column={column} title={column.id} />
					),
					cell: ({ getValue }) => getValue() ?? '-',
					enableResizing: true,
					minSize: 150,
					size: 150,
				},
				{
					id: 'phone',
					accessorKey: 'contact.phone',
					enableSorting: true,
					sortingFn: 'textCaseSensitive',
					header: ({ column }) => (
						<CellHeaderSortable column={column} title={column.id} />
					),
					cell: ({ getValue }) => getValue() ?? '-',
					enableResizing: true,
					minSize: 150,
					size: 150,
				},
        {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row: { original } }) => (
            <div className="flex items-center justify-center gap-3">
                <Link
                    to={`/events/${original.eventId}/guests/${original.id}?${mergeSearchParams(searchParams, { detailsTab: event.waitlistEnabledAt! && original.reviewStatus === ReviewStatus.PENDING ? 'registration-review' : null }).toString()}`}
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
                    <PencilEdit02Icon className="size-5" />
                    <span className="sr-only">Edit guest</span>
                </Link>
                <Button
                    type="button"
                    variant="link"
                    onClick={() => setOpen(true)}
                    className="size-5 !p-0 items-center justify-center text-destructive group focus:outline-none"
                >
                    <UserMinus01Icon className="w-full h-full group-hover:text-destructive" />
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
        },
    }
], [open]);

	const getRowId = useCallback((row: unknown) => (row as Guest).id, [])

	useEffect(() => {
		setSelectedGuestIds(Object.keys(rowSelection).map(key => key))
		// eslint-disable-next-line
	}, [rowSelection])

	return (
		<DataTable
			isFetching={!guests}
			columns={columns}
			data={guests}
			columnResizeMode="onChange"
			getSortedRowModel={getSortedRowModel()}
			getRowId={getRowId}
			state={{ columnPinning, rowSelection }}
			onRowSelectionChange={setRowSelection}
		/>
	)
}
