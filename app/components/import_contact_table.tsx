import {
	ArrowDown02Icon,
	ArrowRight02Icon,
	MinusSignIcon,
	Tick02Icon,
} from '@hugeicons/react'
import {CustomFieldDataType} from '@prisma/client'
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
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type RefObject,
} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {type z} from 'zod'
import {
	ContactSchema,
	type RowSchema,
	type RowsSchema,
} from '~/routes/contacts_+/import'
import {cn} from '~/utils/misc'
import {type MatchesControl} from './contact_import_form'
import {Button} from './ui/button'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from './ui/table'

function adjustTableHeight(
	tableRef: RefObject<HTMLTableElement>,
	virtualHeight: number,
) {
	if (!tableRef.current) return

	const existingPseudoElement = window.getComputedStyle(
		tableRef.current,
		'::after',
	)
	const existingPseudoHeight = parseFloat(existingPseudoElement.height) || 0
	const tableHeight = tableRef.current.clientHeight - existingPseudoHeight
	const pseudoHeight = Math.max(virtualHeight - tableHeight, 0)
	document.documentElement.style.setProperty(
		'--pseudo-height',
		`${pseudoHeight}px`,
	)
	return pseudoHeight
}

export function ImportContactTable({
	rows,
	matches,
	columns,
}: {
	rows: z.infer<typeof RowsSchema>
	matches: MatchesControl
	columns: string[]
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
					switch (column) {
						case 'Phone Number':
							return value ? (
								parsePhoneNumber(value)?.formatInternational()
							) : (
								<MinusSignIcon />
							)
						case 'Birthdate':
							return value ? (
								new Date(value).toLocaleDateString('en-US', {
									month: 'long',
									day: 'numeric',
									year: 'numeric',
								})
							) : (
								<MinusSignIcon />
							)
						default:
							return typeof value === 'string' && value.length > 50
								? value.slice(0, 47).padEnd(50, '.')
								: value || <MinusSignIcon />
					}
				},
			})),
		[columns],
	)
	const table = useReactTable({
		data: rows,
		columns: tableColumns,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
	})

	const {rows: tableRows} = table.getRowModel()
	const parentRef = useRef<HTMLDivElement>(null)
	const scrollableRef = useRef<HTMLDivElement>(null)
	const tableRef = useRef<HTMLTableElement>(null)
	const [isScrollNearBottom, setIsScrollNearBottom] = useState(false)

	const virtualizer = useVirtualizer({
		count: tableRows.length,
		getScrollElement: () => parentRef.current,
		estimateSize: () => 53,
		overscan: 20,
	})
	const virtualItems = virtualizer.getVirtualItems()
	const virtualSize = virtualizer.getTotalSize()
	const headerGroups = table.getHeaderGroups()

	const handlePseudoResize = useCallback(() => {
		return adjustTableHeight(tableRef, virtualSize)
	}, [tableRef, virtualSize])

	const handleScroll = useCallback(() => {
		if (parentRef.current) {
			const scrollPosition = parentRef.current?.scrollTop
			const visibleHeight = parentRef.current?.clientHeight
			setIsScrollNearBottom(scrollPosition > virtualSize * 0.95 - visibleHeight)
		}
	}, [parentRef, virtualSize])

	useEffect(() => {
		const scrollable = parentRef.current
		if (scrollable) scrollable.addEventListener('scroll', handleScroll)
		handlePseudoResize()

		return () => {
			if (scrollable) scrollable.removeEventListener('scroll', handleScroll)
		}
	}, [rows, handleScroll, handlePseudoResize])

	useEffect(() => {
		if (isScrollNearBottom) handlePseudoResize()
	}, [isScrollNearBottom, virtualItems.length, handlePseudoResize])

	return (
		<div className="flow-root max-h-[600px] overflow-scroll" ref={parentRef}>
			<div
				className="inline-block w-full align-middle relative"
				ref={scrollableRef}
				style={{height: `${virtualizer.getTotalSize() + 65}px`}}
			>
				<Table
					className="border-separate border-spacing-0 w-full after:contents[''] after:block after:h-[var(--pseudo-height)]"
					ref={tableRef}
				>
					<TableHeader>
						{headerGroups.map(headerGroup => (
							<TableRow key={headerGroup.id}>
								<TableHead className="border-b border-secondary-50 bg-secondary-50 bg-opacity-75 py-3.5 text-left text-sm font-semibold text-secondary-900 backdrop-blur backdrop-filter whitespace-nowrap px-3">
									<span className="sr-only">row</span>
								</TableHead>
								{headerGroup.headers.map(header => (
									<Header
										header={header}
										key={header.id}
										matchesControl={matches}
									/>
								))}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{virtualItems.map((virtualRow, index) => {
							const row = tableRows[virtualRow.index] as Row<
								z.infer<typeof ContactSchema>
							>
							return (
								<TableRow
									key={row.id}
									style={{
										height: `${virtualRow.size}px`,
										transform: `translateY(${
											virtualRow.start - index * virtualRow.size
										}px)`,
									}}
									className="transform-gpu"
								>
									<TableCell
										className={cn(
											index !== tableRows.length - 1
												? 'border-b border-gray-200'
												: '',
											'whitespace-nowrap px-3 py-4 text-sm text-gray-500 font-semibold',
										)}
									>
										{virtualRow.index + 1}
									</TableCell>
									{row.getVisibleCells().map(cell => {
										return (
											<TableCell
												key={cell.id}
												className={cn(
													index !== tableRows.length - 1
														? 'border-b border-gray-200'
														: '',
													'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
												)}
											>
												{flexRender(
													cell.column.columnDef.cell,
													cell.getContext(),
												)}
											</TableCell>
										)
									})}
								</TableRow>
							)
						})}
					</TableBody>
				</Table>
			</div>
		</div>
	)
}

function Header({
	header,
	matchesControl,
}: {
	header: TanstaskHeader<z.infer<typeof RowSchema>, any>
	matchesControl: MatchesControl
}) {
	const fields = useMemo(() => Object.keys(ContactSchema.shape), [])
	const customDataTypes = Object.keys(CustomFieldDataType)
	const matches = matchesControl.value ? JSON.parse(matchesControl.value) : {}
	const headerId = header.column.columnDef.id || undefined
	const matched = headerId ? Boolean(matches[headerId]) : false
	const headerValue = matched && headerId ? matches[headerId] : 'Select Field'
	const [open, setOpen] = useState(false)

	return (
		<th
			scope="col"
			className={cn(
				'border-b bg-white/50 bg-opacity-75 py-3.5 text-left text-sm font-semibold text-secondary-900 backdrop-blur backdrop-filter whitespace-nowrap px-3',
			)}
			key={header.id}
			colSpan={header.colSpan}
			style={{width: header.getSize()}}
		>
			{header.isPlaceholder ? null : (
				<div className="flex items-center justify-center gap-3">
					{flexRender(header.column.columnDef.header, header.getContext())}
					<ArrowRight02Icon className="size-3 shrink-0" />
					<Popover open={open}>
						<PopoverTrigger
							className={cn(
								'inline-flex w-full justify-between items-center gap-3 rounded-md bg-secondary-50 px-3 py-2 text-sm font-semibold text-secondary-900 shadow-sm ring-1 ring-inset ring-secondary-400 hover:bg-secondary-100',
								{
									'!text-gray-400': !matched,
								},
							)}
							onClick={() => setOpen(prev => !prev)}
						>
							{headerValue}
							<ArrowDown02Icon
								className="-mr-1 size-3 text-secondary-400"
								aria-hidden="true"
							/>
						</PopoverTrigger>

						<PopoverContent align="end" className="max-h-96 overflow-scroll">
							{fields.map(field => (
								<Button
									key={field}
									variant="link"
									shape="sharp"
									onClick={() => {
										matchesControl.change(
											JSON.stringify({
												...matches,
												...(headerId ? {[headerId]: field} : {}),
											}),
										)
										setOpen(false)
									}}
									className={cn(
										'w-full hover:no-underline hover:bg-gray-100 hover:text-gray-900 text-gray-700 text-left flex items-center justify-between gap-3 focus:!ring-0 !px-4 !py-2',
									)}
								>
									{field}
									{headerId && matches[headerId] === field ? (
										<Tick02Icon className="size-4 text-primary" />
									) : null}
								</Button>
							))}
							<div className="px-4 py-3 bg-gray-100">
								<p className="text-sm">
									If this is a custom field, choose the approriate data type
								</p>
							</div>
							{customDataTypes.map(customDataType => (
								<Button
									key={customDataType}
									variant="link"
									shape="sharp"
									onClick={() => {
										matchesControl.change(
											JSON.stringify({
												...matches,
												...(headerId ? {[headerId]: customDataType} : {}),
											}),
										)
										setOpen(false)
									}}
									className={cn(
										'w-full hover:no-underline text-left flex items-center justify-between gap-3 hover:bg-gray-100 hover:text-gray-900 text-gray-700',
									)}
								>
									{capitalCase(customDataType)}
									{headerId && matches[headerId] === customDataType ? (
										<Tick02Icon className="size-4 text-primary" />
									) : null}
								</Button>
							))}
						</PopoverContent>
					</Popover>
				</div>
			)}
		</th>
	)
}
