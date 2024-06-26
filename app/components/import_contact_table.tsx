import {
	Menu,
	MenuButton,
	MenuItem,
	MenuItems,
	Transition,
} from '@headlessui/react'
import {
	ArrowRightIcon,
	CheckIcon,
	ChevronDownIcon,
} from '@heroicons/react/24/outline'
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
import clsx from 'clsx'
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
import {Button} from './button'
import {type MatchesControl} from './contact_import_form'
import {MinusSignIcon} from './icons/minus_icon'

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
	const fields = useMemo(() => Object.keys(ContactSchema.shape), [])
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
				<table
					className="border-separate border-spacing-0 w-full after:contents[''] after:block after:h-[var(--pseudo-height)]"
					ref={tableRef}
				>
					<thead>
						{headerGroups.map(headerGroup => (
							<tr key={headerGroup.id}>
								{headerGroup.headers.map((header, index) => (
									<Header
										header={header}
										fields={fields}
										key={header.id}
										matchesControl={matches}
									/>
								))}
							</tr>
						))}
					</thead>
					<tbody>
						{virtualItems.map((virtualRow, index) => {
							const row = tableRows[virtualRow.index] as Row<
								z.infer<typeof ContactSchema>
							>
							return (
								<tr
									key={row.id}
									style={{
										height: `${virtualRow.size}px`,
										transform: `translateY(${
											virtualRow.start - index * virtualRow.size
										}px)`,
									}}
									className="transform-gpu"
								>
									{row.getVisibleCells().map(cell => {
										return (
											<td
												key={cell.id}
												className={clsx(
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
											</td>
										)
									})}
								</tr>
							)
						})}
					</tbody>
				</table>
			</div>
		</div>
	)
}

function Header({
	header,
	fields,
	matchesControl,
}: {
	header: TanstaskHeader<z.infer<typeof RowSchema>, any>
	fields: string[]
	matchesControl: MatchesControl
}) {
	const matches = matchesControl.value ? JSON.parse(matchesControl.value) : {}
	const headerId = header.column.columnDef.id || undefined
	const matched = headerId && matches[headerId]
	const headerValue = matched ? matches[headerId] : 'Select Field'

	return (
		<th
			scope="col"
			className={clsx(
				'border-b border-secondary-50 bg-secondary-50 bg-opacity-75 py-3.5 text-left text-sm font-semibold text-secondary-900 backdrop-blur backdrop-filter whitespace-nowrap px-3',
			)}
			key={header.id}
			colSpan={header.colSpan}
			style={{width: header.getSize()}}
		>
			{header.isPlaceholder ? null : (
				<div className="flex items-center justify-center gap-3">
					{flexRender(header.column.columnDef.header, header.getContext())}
					<ArrowRightIcon className="size-3" />
					<Menu as="div" className="relative inline-block text-left">
						<div>
							<MenuButton
								className={clsx(
									'inline-flex w-full justify-center items-center gap-3 rounded-md bg-secondary-50 px-3 py-2 text-sm font-semibold text-secondary-900 shadow-sm ring-1 ring-inset ring-secondary-400 hover:bg-secondary-100',
									{
										'!text-gray-400': !matched,
									},
								)}
							>
								{headerValue}
								<ChevronDownIcon
									className="-mr-1 size-3 text-secondary-400"
									aria-hidden="true"
								/>
							</MenuButton>
						</div>

						<Transition
							enter="transition ease-out duration-100"
							enterFrom="transform opacity-0 scale-95"
							enterTo="transform opacity-100 scale-100"
							leave="transition ease-in duration-75"
							leaveFrom="transform opacity-100 scale-100"
							leaveTo="transform opacity-0 scale-95"
						>
							<MenuItems className="absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
								<div className="py-1">
									{fields.map(field => (
										<MenuItem key={field}>
											{({focus}) => (
												<Button
													variant="link"
													onClick={() => {
														matchesControl.change(
															JSON.stringify({
																...matches,
																...(headerId ? {[headerId]: field} : {}),
															}),
														)
													}}
													className={clsx(
														'w-full hover:no-underline text-left flex items-center justify-between gap-3',
														focus
															? 'bg-gray-100 text-gray-900'
															: 'text-gray-700',
													)}
												>
													{field}
													{headerId && matches[headerId] === field ? (
														<CheckIcon className="size-4" />
													) : null}
												</Button>
											)}
										</MenuItem>
									))}
								</div>
							</MenuItems>
						</Transition>
					</Menu>
				</div>
			)}
		</th>
	)
}
