import {
	DndContext,
	KeyboardSensor,
	MouseSensor,
	TouchSensor,
	closestCenter,
	useSensor,
	useSensors,
	type DragEndEvent,
} from '@dnd-kit/core'
import {restrictToHorizontalAxis} from '@dnd-kit/modifiers'
import {
	SortableContext,
	arrayMove,
	horizontalListSortingStrategy,
	useSortable,
} from '@dnd-kit/sortable'
import {CSS} from '@dnd-kit/utilities'
import {
	flexRender,
	getCoreRowModel,
	useReactTable,
	type Column,
	type Header,
	type RowData,
	type TableOptions,
} from '@tanstack/react-table'
import {useVirtualizer} from '@tanstack/react-virtual'
import {ArrowDown, ArrowUp, ArrowUpDown, GripVertical} from 'lucide-react'
import {
	memo,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type CSSProperties,
} from 'react'
import {cn} from '~/utils/misc/misc'
import {Button} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {Skeleton} from './ui/skeleton'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from './ui/table'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

type DataTableProps = Omit<TableOptions<any>, 'getCoreRowModel'> & {
	isFetching: boolean
	skeletonItemsLength?: number
	onSubmitted?: boolean
	headerSize?: number
}

declare module '@tanstack/table-core' {
	// eslint-disable-next-line
	interface ColumnMeta<TData extends RowData, TValue> {
		align?: 'left' | 'center' | 'right' | 'justify' | 'start' | 'end'
		isDraggable?: boolean
		lastChild?: boolean
	}
	// eslint-disable-next-line
	interface TableMeta<TData extends RowData> {
		rowHeight?: string
	}
}

export function CellHeaderSortable<TData>({
	column,
	title,
}: {
	column: Column<TData>
	title: string
}) {
	const onClick = (value: boolean) => {
		column.toggleSorting(value)
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="link"
					className="-ml-3 h-8 data-[state=open]:bg-accent w-full"
				>
					<div
						className={cn(
							column.getSize() < 200
								? 'truncate overflow-hidden whitespace-nowrap'
								: '',
						)}
					>
						<span className="capitalize">{title}</span>
					</div>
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
				<DropdownMenuItem onClick={() => onClick(false)}>
					<ArrowUp className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
					Asc
				</DropdownMenuItem>
				<DropdownMenuItem onClick={() => onClick(true)}>
					<ArrowDown className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
					Desc
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}

export function CellRowWithTooltip({values}: {values: Array<string>}) {
	return (
		<Tooltip>
			<TooltipTrigger>
				<div className="truncate w-[250px] hover:cursor-pointer text-left">
					{values.map((item, index) => (
						<span key={index}>
							<small className="text-sm font-medium leading-none">{item}</small>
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
	)
}

function HeaderCell({
	header,
	columnResizeMode,
	customStyle,
}: {
	header: Header<RowData, any>
	columnResizeMode?: DataTableProps['columnResizeMode']
	customStyle?: CSSProperties
}) {
	const {attributes, isDragging, listeners, setNodeRef, transform} =
		useSortable({
			id: header.column.id,
		})

	const style: CSSProperties = {
		opacity: isDragging ? 0.8 : 1,
		position: 'relative',
		transform: CSS.Translate.toString(transform),
		transition: 'width transform 0.2s ease-in-out',
		whiteSpace: 'nowrap',
		width: header.column.getSize(),
		zIndex: isDragging ? 1 : 0,
		...(customStyle && {...customStyle}),
	}
	const isDraggable = header.column.columnDef.meta?.isDraggable ?? true

	return (
		<TableHead
			key={header.id}
			className={cn(
				header.column.columnDef.meta?.align
					? `text-${header.column.columnDef.meta?.align}`
					: 'text-center',
				'relative border-b groupe',
			)}
			scope="col"
			style={{width: `calc(var(--header-${header?.id}-size) * 1px)`, ...style}}
			ref={setNodeRef}
		>
			{isDraggable ? (
				<div className="flex items-center gap-2">
					<GripVertical
						className="h-4 w-4 cursor-grab text-muted-foreground"
						{...attributes}
						{...listeners}
					/>
					{header.isPlaceholder
						? null
						: flexRender(header.column.columnDef.header, header.getContext())}
				</div>
			) : header.isPlaceholder ? null : (
				flexRender(header.column.columnDef.header, header.getContext())
			)}
			{columnResizeMode === 'onChange' &&
			header.column.columnDef.enableResizing ? (
				<div
					{...{
						onDoubleClick: () => header.column.resetSize(),
						onMouseDown: header.getResizeHandler(),
						onTouchStart: header.getResizeHandler(),
						className: `absolute top-0 right-0 h-full w-1.5 cursor-col-resize select-none touch-auto z-10 ${
							header.column.getIsResizing()
								? 'bg-primary/50'
								: 'bg-transparent hover:bg-primary/20'
						}`,
					}}
				>
					<div className="absolute top-0 right-0 h-full w-0.5 bg-border hover:bg-primary/50" />
				</div>
			) : null}
		</TableHead>
	)
}

function LocalistaTable({
	isFetching,
	skeletonItemsLength,
	onSubmitted,
	headerSize = 96,
	...rest
}: DataTableProps) {
	const [columnOrder, setColumnOrder] = useState<string[]>(() =>
		rest.columns.map(c => c.id!),
	)

	const table = useReactTable({
		getCoreRowModel: getCoreRowModel(),
		...rest,
		state: {
			...rest.state,
			columnOrder: rest.state?.columnOrder || columnOrder,
		},
		onColumnOrderChange: rest.onColumnOrderChange || setColumnOrder,
	})

	function handleDragEnd(event: DragEndEvent) {
		const {active, over} = event
		if (active && over && active.id !== over.id) {
			const arrayOrder = rest.state?.columnOrder || columnOrder
			const oldIndex = arrayOrder.indexOf(active.id as string)
			const newIndex = arrayOrder.indexOf(over.id as string)
			const isColumnOveredNotDraggable = rest.columns.some(
				item => item.id === over.id && item.meta?.isDraggable === false,
			)
			if (isColumnOveredNotDraggable) return

			const newOrder = arrayMove(arrayOrder, oldIndex, newIndex)

			if (rest.state?.columnOrder) {
				table.setColumnOrder(newOrder)
				return
			}

			setColumnOrder(newOrder)
		}
	}

	const sensors = useSensors(
		useSensor(MouseSensor, {}),
		useSensor(TouchSensor, {}),
		useSensor(KeyboardSensor, {}),
	)

	const {rows} = table.getRowModel()
	const parentRef = useRef<HTMLDivElement>(null)

	const virtualizer = useVirtualizer({
		count: rows.length,
		getScrollElement: () => parentRef.current,
		estimateSize: () => headerSize,
		overscan: 20,
		measureElement: node => {
			const rowHeight = node?.getBoundingClientRect().height || headerSize || 40
			return rowHeight
		},
	})
	const columnSizeInfo = table.getState().columnSizingInfo
	const columnSizing = table.getState().columnSizing

	const columnSizeVars = useMemo(() => {
		if (!rest.columnResizeMode) return {}

		const headers = table.getFlatHeaders()
		const colSizes: {[key: string]: number} = {}
		for (let i = 0; i < headers.length; i++) {
			const header = headers[i]!
			colSizes[`--header-${header.id}-size`] = header.getSize()
			colSizes[`--col-${header.column.id}-size`] = header.column.getSize()
		}
		return colSizes
		// eslint-disable-next-line
	}, [rest.columnResizeMode, columnSizeInfo, columnSizing])

	const getCommonPinningStyles = useCallback(
		(column: Column<RowData>): CSSProperties => {
			const isPinned = column.getIsPinned()

			return {
				left: isPinned === 'left' ? `${column.getStart('left')}px` : undefined,
				right:
					isPinned === 'right' ? `${column.getAfter('right')}px` : undefined,
				position: isPinned ? 'sticky' : 'relative',
				width: column.getSize(),
				zIndex: isPinned ? 10 : 0,
			}
		},
		[],
	)

	useEffect(() => {
		table.toggleAllPageRowsSelected(false)
		// eslint-disable-next-line
	}, [rest.state?.pagination])

	useEffect(() => {
		if (onSubmitted) {
			table.toggleAllPageRowsSelected(false)
		}
		// eslint-disable-next-line
	}, [onSubmitted])

	let componentTableBody

	if (isFetching) {
		componentTableBody = Array(skeletonItemsLength ?? 15)
			.fill(0)
			.map((_, i) => (
				<TableRow
					key={i}
					style={{height: table.options.meta?.rowHeight ?? 'auto'}}
				>
					{table.getAllColumns().map((_, p) => (
						<TableCell key={p}>
							<Skeleton className="h-4 max-w-[200px]" />
						</TableCell>
					))}
				</TableRow>
			))
	} else if (table.getRowModel().rows?.length) {
		componentTableBody = virtualizer.getVirtualItems().map(virtualRow => {
			const row = rows[virtualRow.index]
			if (!row) return null

			return (
				<TableRow
					key={row.id}
					data-state={row.getIsSelected() ? 'selected' : undefined}
					style={{
						height: `${virtualRow.size}px`,
					}}
				>
					{row.getVisibleCells().map(cell => (
						<TableCell
							key={cell.id}
							className={cn(
								'transition-colors group-hover:bg-accent',
								cell.column.columnDef.meta?.align
									? `text-${cell.column.columnDef.meta?.align}`
									: 'text-center',
								{'pr-0': cell.column.columnDef.meta?.lastChild},
							)}
							style={{...getCommonPinningStyles(cell.column)}}
						>
							{flexRender(cell.column.columnDef.cell, cell.getContext())}
						</TableCell>
					))}
				</TableRow>
			)
		})
	} else {
		componentTableBody = (
			<TableRow>
				<TableCell colSpan={rest.columns.length} className="h-4 text-center">
					No results
				</TableCell>
			</TableRow>
		)
	}

	return (
		<DndContext
			collisionDetection={closestCenter}
			modifiers={[restrictToHorizontalAxis]}
			onDragEnd={handleDragEnd}
			sensors={sensors}
		>
			<div
				ref={parentRef}
				className="overflow-auto min-w-full maw-w-full w-[100vh] h-full"
				style={{position: 'relative'}}
			>
				<div
					style={{
						height: rest.manualPagination
							? 'auto'
							: `${virtualizer.getTotalSize()}px`,
						width: '100%',
						position: 'relative',
					}}
				>
					<Table
						style={{
							...columnSizeVars,
							width: table.getTotalSize(),
						}}
						className="caption-bottom text-sm border-separate border-spacing-0 min-w-full table-fixed"
					>
						<TableHeader className="h-12 sticky top-0 bg-background z-10">
							{table.getHeaderGroups().map(headerGroup => (
								<TableRow key={headerGroup.id}>
									<SortableContext
										items={columnOrder}
										strategy={horizontalListSortingStrategy}
									>
										{headerGroup.headers.map(header => (
											<HeaderCell
												key={header.id}
												header={header}
												customStyle={{...getCommonPinningStyles(header.column)}}
												columnResizeMode={rest.columnResizeMode}
											/>
										))}
									</SortableContext>
								</TableRow>
							))}
						</TableHeader>
						<TableBody
							className="relative w-full"
							style={{
								height:
									rows.length > 0 ? `${virtualizer.getTotalSize()}px` : 'auto',
							}}
						>
							{componentTableBody}
						</TableBody>
					</Table>
				</div>
			</div>
		</DndContext>
	)
}

export const DataTable = memo(LocalistaTable)
