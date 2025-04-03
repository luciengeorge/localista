import {
    ColumnResizeMode,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
	type Column,
	type ColumnDef,
	type PaginationState,
	type RowSelectionState,
	type VisibilityState,
} from '@tanstack/react-table'
import {useEffect, useMemo, type Dispatch, type SetStateAction} from 'react'

import {
	ArrowDown,
	ArrowLeft,
	ArrowRight,
	ArrowUp,
	ArrowUpDown,
	Loader2,
} from 'lucide-react'

import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from './ui/table'

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'

import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

import {Skeleton} from './ui/skeleton'

import {Button} from './ui/button'
import { cn } from '~/utils/misc/misc'

interface DataTableProps<TData, TValue> {
	columns: ColumnDef<TData, TValue>[]
	data: TData[]
	isFetching: boolean
	shouldManagePagination?: boolean
	skeletonItemsLength?: number
	onSubmitted?: boolean
	columnResizeMode?: ColumnResizeMode
	pagination?: PaginationState
	columnVisibility?: VisibilityState
	rowSelected?: RowSelectionState
	onPaginationChange?: Dispatch<SetStateAction<PaginationState>>
	onRowSelectionChange?: Dispatch<SetStateAction<RowSelectionState>>
	onColumnVisibilityChange?: Dispatch<SetStateAction<VisibilityState>>
}

export function CellHeaderSortable({
	column,
	title,
}: {
	column: Column<{}>
	title: string
}) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					className="-ml-3 h-8 data-[state=open]:bg-accent"
				>
					<span className="capitalize">{title}</span>
					{column.getIsSorted() === 'desc' ? (
						<ArrowDown className="w-4 h-4 ml-2" />
					) : column.getIsSorted() === 'asc' ? (
						<ArrowUp className="w-4 h-4 ml-2" />
					) : (
						<ArrowUpDown className="w-4 h-4 ml-2" />
					)}
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent>
				<DropdownMenuItem onClick={() => column.toggleSorting(false)}>
					<ArrowUp className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
					Asc
				</DropdownMenuItem>
				<DropdownMenuItem onClick={() => column.toggleSorting(true)}>
					<ArrowDown className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
					Desc
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}

export function CellRowWithTooltip({values}: {values: Array<string>}) {
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger>
					<div className="truncate w-[250px] hover:cursor-pointer text-left">
						{values.map((item, index) => (
							<span key={index}>
								<small className="text-sm font-medium leading-none">
									{item}
								</small>
								,
							</span>
						))}
					</div>
				</TooltipTrigger>
				<TooltipContent>
					{values.map((item, index) => (
						<span key={index}>
							<small className="ml-1 text-sm font-medium leading-none">
								{item}
							</small>
							,
						</span>
					))}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	)
}

export function DataTable<TData, TValue>({
	columns,
	data,
	columnVisibility,
	isFetching,
	rowSelected,
	pagination,
	shouldManagePagination = false,
	skeletonItemsLength,
	onSubmitted,
	columnResizeMode,
	onPaginationChange,
	onRowSelectionChange,
	onColumnVisibilityChange,
}: DataTableProps<TData, TValue>) {
	const table = useReactTable({
		data,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		manualPagination: shouldManagePagination,
		...(onRowSelectionChange && {onRowSelectionChange}),
		...(onColumnVisibilityChange && {onColumnVisibilityChange}),
		...(onPaginationChange && {onPaginationChange}),
		...(columnResizeMode && {columnResizeMode}),
		state: {
			...(rowSelected && {rowSelection: rowSelected}),
			...(columnVisibility && {columnVisibility: columnVisibility}),
			...(pagination && {pagination: pagination}),
		},
	})

	let componentTableBody

	if (isFetching) {
		componentTableBody = Array(skeletonItemsLength ?? 15)
			.fill(0)
			.map((_, i) => (
				<TableRow key={i}>
					{table.getAllColumns().map((col, p) => (
						<TableCell key={p}>
							<Skeleton className="h-4 max-w-[200px]" />
						</TableCell>
					))}
				</TableRow>
			))
	} else if (table.getRowModel().rows?.length) {
		componentTableBody = table.getRowModel().rows.map(row => (
			<TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
				{row.getVisibleCells().map(cell => (
					<TableCell key={cell.id} className="text-center">
						{flexRender(cell.column.columnDef.cell, cell.getContext())}
					</TableCell>
				))}
			</TableRow>
		))
	} else {
		componentTableBody = (
			<TableRow>
				<TableCell colSpan={columns.length} className="h-4 text-center">
					No results
				</TableCell>
			</TableRow>
		)
	}

	const columnSizeVars = useMemo(() => {
		if (!columnResizeMode) return {}

    const headers = table.getFlatHeaders()
    const colSizes: { [key: string]: number } = {}
    for (let i = 0; i < headers.length; i++) {
      const header = headers[i]!
      colSizes[`--header-${header.id}-size`] = header.getSize()
      colSizes[`--col-${header.column.id}-size`] = header.column.getSize()
    }
    return colSizes
  }, [columnResizeMode, table.getState().columnSizingInfo, table.getState().columnSizing])

	useEffect(() => {
		table.toggleAllPageRowsSelected(false)
		// eslint-disable-next-line
	}, [pagination])

	useEffect(() => {
		if (onSubmitted) {
			table.toggleAllPageRowsSelected(false)
		}
		// eslint-disable-next-line
	}, [onSubmitted])

	return (
		<>
			<div className="inline-block min-w-full align-middle table-wrapper h-full">
					<Table style={{...columnSizeVars, width: table.getTotalSize()}} className="caption-bottom text-sm border-separate border-spacing-0">
						<TableHeader>
							{table.getHeaderGroups().map(headerGroup => (
								<TableRow key={headerGroup.id}>
									{headerGroup.headers.map(header => {
										return (
											<TableHead
												key={header.id}
												className={cn(
													(header.column.columnDef.meta as any)?.align || '',
													'relative text-center border-b groupe',
												)}
												scope='col'
												style={{width: `calc(var(--header-${header?.id}-size) * 1px)`}}
											>
												{header.isPlaceholder
													? null
													: flexRender(
															header.column.columnDef.header,
															header.getContext(),
														)}
												{
													columnResizeMode === 'onChange' && header.column.columnDef.enableResizing &&
														<div
															{...{
																onDoubleClick: () => header.column.resetSize(),
																onMouseDown: header.getResizeHandler(),
																onTouchStart: header.getResizeHandler(),
																className: `absolute top-0 right-0 h-full w-1.5 cursor-col-resize select-none touch-auto z-10 ${
																	header.column.getIsResizing() ? 'bg-primary/50' : 'bg-transparent hover:bg-primary/20'
																}`,
															}}
														>
															<div className="absolute top-0 right-0 h-full w-0.5 bg-border hover:bg-primary/50" />
														</div>
												}
											</TableHead>
										)
									})}
								</TableRow>
							))}
						</TableHeader>
						<TableBody>{componentTableBody}</TableBody>
					</Table>
			</div>
			{pagination ? (
				<div className="flex items-center justify-end space-x-2 py-">
					<Button
						disabled={!pagination.pageIndex || isFetching}
						variant="ghost"
						size="sm"
						className="flex justify-between items-center"
						onClick={() => table.previousPage()}
					>
						{isFetching ? (
							<Loader2 className="w-4 h-4 animate-spin" />
						) : (
							<ArrowLeft className="w-4 h-4" />
						)}
						Previous
					</Button>
					<Button
						disabled={data.length < pagination.pageSize || isFetching}
						variant="ghost"
						size="sm"
						className="flex justify-between items-center"
						onClick={() => table.nextPage()}
					>
						Next
						{isFetching ? (
							<Loader2 className="w-4 h-4 animate-spin" />
						) : (
							<ArrowRight className="w-4 h-4" />
						)}
					</Button>
				</div>
			) : null}
		</>
	)
}
