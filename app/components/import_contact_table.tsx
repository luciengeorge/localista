import TickMarkIcon from '@/components/icons/tick-mark-icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {ContactSchema, type RowSchema} from '@/utils/contacts/schemas'
import {cn} from '@/utils/misc/misc'
import {
	ArrowDown01Icon,
	ArrowRight02Icon,
	MinusSignIcon,
} from '@hugeicons/react'
import {CustomFieldDataType, type CustomField} from '@prisma/client'
import {
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
	type ColumnDef,
	type Row,
	type Header as TanstaskHeader,
} from '@tanstack/react-table'
import {useVirtualizer} from '@tanstack/react-virtual'
import {capitalCase} from 'change-case'
import {format} from 'date-fns'
import {useCallback, useMemo, useRef, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {type z} from 'zod'
import {type ParsedCSVRowInfo} from '../routes/api+/contacts+/parse-csv'
import {type InputControlType} from '../types/conform'
import {Button} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from './ui/table'

export function ImportContactTable({
	rows,
	matches,
	columns,
	ignoredColumns,
	setIgnoredColumns,
	customFields,
}: {
	rows: ParsedCSVRowInfo[]
	matches: InputControlType
	columns: string[]
	ignoredColumns: string[]
	setIgnoredColumns: React.Dispatch<React.SetStateAction<string[]>>
	customFields: Pick<CustomField, 'id' | 'name'>[]
}) {
	const tableColumns = useMemo<ColumnDef<z.infer<typeof RowSchema>>[]>(
		() =>
			columns.map(column => ({
				id: column,
				header: capitalCase(column),
				accessorKey: column,
				size: 53,
				accessorFn: row => {
					const value = row[column]

					if (value === null || value === undefined || value === '') {
						return null
					}

					switch (true) {
						case /(phone|tel|mobile|cell|fax)/i.test(column):
							return value
								? parsePhoneNumber(value)?.formatInternational() || value
								: null

						case value instanceof Date:
							try {
								return format(value, 'dd/MM/yyyy HH:mm')
							} catch {
								return value
							}

						case typeof value === 'boolean':
							return value ? 'Yes' : 'No'

						case typeof value === 'number':
							return value.toString()

						case typeof value === 'string':
							return value.length > 50
								? value.slice(0, 47).padEnd(50, '.')
								: value

						default:
							if (typeof value === 'object' && value !== null) {
								try {
									return JSON.stringify(value)
								} catch {
									return '[object]'
								}
							}
							return String(value)
					}
				},
				cell: ({getValue}) => {
					const value = getValue()
					return (
						value || <MinusSignIcon className="mx-auto text-muted-foreground" />
					)
				},
			})),
		[columns],
	)
	const tableData = useMemo(
		() => rows.map(row => ({...row.row, originalIndex: row.originalIndex})),
		[rows],
	)
	const table = useReactTable({
		data: tableData,
		columns: tableColumns,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
	})

	const {rows: tableRows} = table.getRowModel()
	const parentRef = useRef<HTMLDivElement>(null)
	const tableRef = useRef<HTMLTableElement>(null)

	const virtualizer = useVirtualizer({
		count: tableRows.length,
		getScrollElement: () => parentRef.current,
		estimateSize: () => 53,
		overscan: 20,
	})
	const virtualItems = virtualizer.getVirtualItems()
	const headerGroups = table.getHeaderGroups()

	return (
		<div>
			<div className="flow-root max-h-[600px] overflow-auto">
				<div
					className="table-wrapper relative inline-block w-full align-middle"
					ref={parentRef}
					style={{height: `${virtualizer.getTotalSize() + 65}px`}}
				>
					<Table
						className="w-full border-separate border-spacing-0"
						ref={tableRef}
					>
						<TableHeader>
							{headerGroups.map(headerGroup => (
								<TableRow key={headerGroup.id}>
									<TableHead className="th" scope="col">
										<span className="sr-only">row</span>
									</TableHead>
									{headerGroup.headers.map(header => (
										<Header
											header={header}
											key={header.id}
											matchesControl={matches}
											ignoredColumns={ignoredColumns}
											setIgnoredColumns={setIgnoredColumns}
											customFields={customFields}
										/>
									))}
									<TableHead className="th" scope="col">
										<span className="sr-only">ignore</span>
									</TableHead>
								</TableRow>
							))}
						</TableHeader>
						<TableBody>
							{virtualItems.map((virtualRow, index) => {
								const row = tableRows[virtualRow.index] as Row<
									z.infer<typeof ContactSchema>
								>
								const offset =
									Number.isFinite(virtualRow.start) &&
									Number.isFinite(virtualRow.size)
										? virtualRow.start - index * virtualRow.size
										: 0
								return (
									<TableRow
										key={row.id}
										style={{
											height: `${virtualRow.size}px`,
											transform: `translateY(${offset}px)`,
										}}
										className="transform-gpu"
									>
										<TableCell
											className="td relative px-7 sm:w-12 sm:px-6"
											scope="row"
										>
											#{(row.original.originalIndex as number) + 1}
										</TableCell>
										{row.getVisibleCells().map(cell => {
											const isIgnored = cell.column.columnDef.id
												? ignoredColumns.includes(cell.column.columnDef.id)
												: true
											if (isIgnored) return null

											return (
												<TableCell
													key={cell.id}
													className="td relative px-7 sm:w-12 sm:px-6"
													scope="row"
												>
													{flexRender(
														cell.column.columnDef.cell,
														cell.getContext(),
													)}
												</TableCell>
											)
										})}
										<TableCell />
									</TableRow>
								)
							})}
						</TableBody>
					</Table>
				</div>
			</div>
		</div>
	)
}

function Header({
	header,
	matchesControl,
	ignoredColumns,
	setIgnoredColumns,
	customFields,
}: {
	header: TanstaskHeader<z.infer<typeof RowSchema>, unknown>
	matchesControl: InputControlType
	ignoredColumns: string[]
	setIgnoredColumns: React.Dispatch<React.SetStateAction<string[]>>
	customFields: Pick<CustomField, 'id' | 'name'>[]
}) {
	const fields = useMemo(
		() => Object.keys(ContactSchema.shape).filter(field => field !== 'tags'),
		[],
	)
	const customDataTypes = Object.keys(CustomFieldDataType)
	const matches: Record<string, string> = useMemo(() => {
		const val = matchesControl.value
		if (typeof val !== 'string') return {}
		try {
			const parsed = JSON.parse(val)
			return typeof parsed === 'object' && parsed !== null ? parsed : {}
		} catch {
			return {}
		}
	}, [matchesControl.value])
	const matchesValues = new Set(Object.values(matches))
	const headerId = header.column.columnDef.id || undefined
	const matched = headerId ? Boolean(matches[headerId]) : false
	const headerValue = matched && headerId ? matches[headerId] : 'Select Field'
	const allowHide = Boolean(
		headerValue &&
			!['channel', 'firstName', 'lastName', 'email'].includes(headerValue),
	)
	const [open, setOpen] = useState(false)
	const usedColumns = Object.values(matches).filter(col => fields.includes(col))

	const isIgnored = headerId ? ignoredColumns.includes(headerId) : true

	const onClick = useCallback(
		(field: string) => {
			matchesControl.change(
				JSON.stringify({
					...matches,
					...(headerId ? {[headerId]: field} : {}),
				}),
			)
			setOpen(false)
		},
		[headerId, matches, matchesControl, setOpen],
	)

	if (isIgnored) return null

	return (
		<TableHead
			scope="col"
			className="th"
			key={header.id}
			colSpan={header.colSpan}
			style={{width: header.getSize()}}
		>
			{header.isPlaceholder ? null : (
				<div className="flex items-center justify-center gap-3">
					<div className="flex items-center gap-1">
						{flexRender(header.column.columnDef.header, header.getContext())}
						{allowHide ? (
							<button
								type="button"
								className="text-xs text-destructive"
								onClick={() => {
									setIgnoredColumns(prev => {
										if (headerId && !prev.includes(headerId)) {
											return [...prev, headerId]
										}
										return prev
									})
								}}
							>
								<span className="sr-only">ignore column</span>
								<XMarkIcon className="size-3" />
							</button>
						) : null}
					</div>
					<ArrowRight02Icon className="size-3 shrink-0" />
					<DropdownMenu open={open} onOpenChange={setOpen}>
						<DropdownMenuTrigger
							className={cn(
								'inline-flex w-full items-center justify-between gap-3 rounded-md bg-secondary-50 px-3 py-2 text-sm font-semibold text-secondary-900 shadow-sm ring-1 ring-inset ring-secondary-400 hover:bg-secondary-100',
								{
									'!text-muted-foreground': !matched,
								},
							)}
							onClick={() => setOpen(prev => !prev)}
						>
							{capitalCase(headerValue ?? '')}
							<ArrowDown01Icon
								className="-mr-1 size-3 text-secondary-900"
								aria-hidden="true"
							/>
						</DropdownMenuTrigger>

						<DropdownMenuContent
							align="end"
							className="max-h-96 max-w-56 overflow-scroll"
						>
							<DropdownMenuLabel>Columns</DropdownMenuLabel>
							<DropdownMenuSeparator />
							{fields.map(field => (
								<Button
									key={field}
									variant="link"
									shape="sharp"
									disabled={usedColumns.includes(field)}
									onClick={() => onClick(field)}
									className={cn(
										'w-full justify-between !px-4 !py-2 text-left text-gray-700 hover:bg-gray-100 hover:text-gray-900 hover:no-underline focus:!ring-0',
									)}
								>
									{field}
									{(headerId && matches[headerId] === field) ||
									usedColumns.includes(field) ? (
										<TickMarkIcon className="size-4 text-primary" />
									) : null}
								</Button>
							))}
							{customFields.length > 0 ? (
								<>
									<DropdownMenuLabel>Custom Fields</DropdownMenuLabel>
									<DropdownMenuSeparator />
									{customFields.map(customField => (
										<Button
											key={customField.id}
											variant="link"
											shape="sharp"
											disabled={
												!!headerId && matchesValues.has(customField.name)
											}
											onClick={() => onClick(customField.name)}
											className={cn(
												'w-full justify-between text-left text-gray-700 hover:bg-gray-100 hover:text-gray-900 hover:no-underline',
											)}
										>
											{capitalCase(customField.name)}
											{headerId && matchesValues.has(customField.name) ? (
												<TickMarkIcon className="size-4 text-primary" />
											) : null}
										</Button>
									))}
								</>
							) : null}
							<DropdownMenuLabel>Data Type</DropdownMenuLabel>
							<DropdownMenuSeparator />
							{customDataTypes.map(customDataType => (
								<Button
									key={customDataType}
									variant="link"
									shape="sharp"
									onClick={() => onClick(customDataType)}
									className={cn(
										'w-full justify-between text-left text-gray-700 hover:bg-gray-100 hover:text-gray-900 hover:no-underline',
									)}
								>
									{capitalCase(customDataType)}
									{headerId && matches[headerId] === customDataType ? (
										<TickMarkIcon className="size-4 text-primary" />
									) : null}
								</Button>
							))}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			)}
		</TableHead>
	)
}
