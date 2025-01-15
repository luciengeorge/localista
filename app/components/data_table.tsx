import {
	ColumnDef,
	flexRender,
	getCoreRowModel,
	useReactTable,
} from "@tanstack/react-table"

import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "./ui/table"

import { Skeleton}  from './ui/skeleton';

interface DataTableProps<TData, TValue> {
	columns: ColumnDef<TData, TValue>[]
	data: TData[]
	isFetching: boolean
}

export function DataTable<TData, TValue>({
	columns,
	data,
	isFetching,
}: DataTableProps<TData, TValue>) {
	const table = useReactTable({
		data,
		columns,
		getCoreRowModel: getCoreRowModel(),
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
						<TableCell key={p}><Skeleton className="h-4 max-w-[200px]"/></TableCell>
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
									<TableHead key={header.id}>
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
