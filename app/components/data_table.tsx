import {type Dispatch, type SetStateAction } from "react"
import {
	ColumnDef,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
	type VisibilityState,
	type Column,
	type RowSelectionState,
} from "@tanstack/react-table"

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "./ui/table"

import {
	DropdownMenu,
	DropdownMenuTrigger,
	DropdownMenuItem,
	DropdownMenuContent
} from "./ui/dropdown-menu"

import {
	TooltipProvider,
	Tooltip,
	TooltipTrigger,
	TooltipContent,
} from './ui/tooltip'

import { Skeleton } from './ui/skeleton';

import { Button } from './ui/button'

interface DataTableProps<TData, TValue> {
	columns: ColumnDef<TData, TValue>[]
	data: TData[]
	isFetching: boolean
	columnVisibility?: VisibilityState
	rowSelected?: RowSelectionState
	onRowSelectionChange?:  Dispatch<SetStateAction<RowSelectionState>>
	onColumnVisibilityChange?: Dispatch<SetStateAction<VisibilityState>>
}

export function CellHeaderSortable({
	column,
	title,
}: { column: Column<{}>, title: string }) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger>
				<Button variant="ghost" className="-ml-3 h-8 data-[state=open]:bg-accent">
					<span className="capitalize">{title}</span>
					{
						column.getIsSorted() === 'desc' ?
							<ArrowDown className="w-4 h-4 ml-2" />
							: column.getIsSorted() === 'asc' ?
								<ArrowUp className="w-4 h-4 ml-2" />
								: <ArrowUpDown className="w-4 h-4 ml-2" />
					}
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
			</DropdownMenuContent >
		</DropdownMenu >
	);
}

export function CellRowWithTooltip({
	values,
}: { values: Array<string>}) {
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger>
					<div className="truncate w-[200px] hover:cursor-pointer">
						{
							values.map((item, index) => <span key={index}><small className="text-sm font-medium leading-none">{item}</small>,</span>)
						}
					</div>
				</TooltipTrigger>
				<TooltipContent>
						{
							values.map((item, index) => <span key={index}><small className="ml-1 text-sm font-medium leading-none">{item}</small>,</span>)
						}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}

export function DataTable<TData, TValue>({
	columns,
	data,
	columnVisibility,
	isFetching,
	rowSelected,
	onRowSelectionChange,
	onColumnVisibilityChange,
}: DataTableProps<TData, TValue>) {
	const table = useReactTable({
		data,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		...(onRowSelectionChange && {onRowSelectionChange}),
		...(onColumnVisibilityChange && {onColumnVisibilityChange}),
		state: {
			...(rowSelected && { rowSelection: rowSelected }),
			...(columnVisibility && { ...columnVisibility }),
		},
	})

	let componentTableBody;

	if (table.getRowModel().rows?.length) {
		componentTableBody = table.getRowModel().rows.map(row => (
			<TableRow
				key={row.id}
				data-state={row.getIsSelected() && "selected"}
			>
				{row.getVisibleCells().map((cell) => (
					<TableCell key={cell.id}>
						{flexRender(cell.column.columnDef.cell, cell.getContext())}
					</TableCell>
				))}
			</TableRow>
		));
	} else if (isFetching) {
		componentTableBody = Array(15).fill(0).map((_, i) => (
			<TableRow key={i}>
				{
					table.getAllColumns().map((col, p) => (
						<TableCell key={p}><Skeleton className="h-4 max-w-[200px]" /></TableCell>
					))
				}
			</TableRow>
		));
	} else {
		<TableCell colspan={columns.length} className="h-24 text-center">No results</TableCell>
	}

	return (
		<div className="rounded-md border">
			<Table>
				<TableHeader>
					{table.getHeaderGroups().map((headerGroup) => (
						<TableRow key={headerGroup.id}>
							{headerGroup.headers.map((header) => {
								return (
									<TableHead key={header.id} className={(header.column.columnDef.meta as any)?.align || ''}>
										{header.isPlaceholder
											? null
											: flexRender(
												header.column.columnDef.header,
												header.getContext()
											)}
									</TableHead>
								)
							})}
						</TableRow>
					))}
				</TableHeader>
				<TableBody>
					{componentTableBody}
				</TableBody>
			</Table>
		</div>
	)
}
