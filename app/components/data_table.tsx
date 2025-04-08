import {
	flexRender,
	getCoreRowModel,
	useReactTable,
	type TableOptions,
	type Column,
    RowData,
} from '@tanstack/react-table'

import { GripVertical } from "lucide-react"

import {CSSProperties, useCallback, useEffect, useMemo, useState} from 'react'

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core'

import { restrictToHorizontalAxis } from '@dnd-kit/modifiers'

import {
  arrayMove,
  SortableContext,
  horizontalListSortingStrategy,
	useSortable
} from '@dnd-kit/sortable'

import { CSS } from '@dnd-kit/utilities'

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

type DataTableProps =  Omit<TableOptions<RowData>, 'getCoreRowModel'> & {
	isFetching: boolean
	shouldManagePagination?: boolean
	skeletonItemsLength?: number
	onSubmitted?: boolean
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

function HeaderCell({
	header,
	columnResizeMode,
	customStyle
}: {
	header: object,
	columnResizeMode?: DataTableProps['columnResizeMode']
	customStyle?: CSSProperties,
}) {
	const { attributes, isDragging, listeners, setNodeRef, transform } =
		useSortable({
			id: header.column.id,
		})

  const style: CSSProperties = {
    opacity: isDragging ? 0.8 : 1,
    position: 'relative',
    transform: CSS.Translate.toString(transform), // translate instead of transform to avoid squishing
    transition: 'width transform 0.2s ease-in-out',
    whiteSpace: 'nowrap',
    width: header.column.getSize(),
    zIndex: isDragging ? 1 : 0,
		...(customStyle && { ...customStyle })
  }

	return (
		<TableHead
			key={header.id}
			className={cn(
				(header.column.columnDef.meta as any)?.align || '',
				'relative text-center border-b groupe',
			)}
			scope='col'
			style={{width: `calc(var(--header-${header?.id}-size) * 1px)`, ...style}}
			ref={setNodeRef}
		>
			{
				header.column.columnDef.meta?.isDraggable ?? true ? (
					<div className="flex items-center gap-2" {...attributes} {...listeners}>
						<GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" />
						{header.isPlaceholder
							? null
							: flexRender(
									header.column.columnDef.header,
									header.getContext(),
								)}
					</div>
				) : 
				header.isPlaceholder
					? null
					: flexRender(
							header.column.columnDef.header,
							header.getContext(),
						)
				
			}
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
	);
}

export function DataTable({
	isFetching,
	shouldManagePagination = false,
	skeletonItemsLength,
	onSubmitted,
	...rest
}: DataTableProps) {
	const [columnOrder, setColumnOrder] = useState<string[]>(() =>
    rest.columns.map(c => c.id!)
  )

	function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (active && over && active.id !== over.id) {
      setColumnOrder(columnOrder => {
        const oldIndex = columnOrder.indexOf(active.id as string)
        const newIndex = columnOrder.indexOf(over.id as string)
        return arrayMove(columnOrder, oldIndex, newIndex) //this is just a splice util
      })
    }
  }

	const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {})
  )

	const table = useReactTable({
		getCoreRowModel: getCoreRowModel(),
		...rest,
		state: {
			...rest.state,
			columnOrder,
		},
		onColumnOrderChange: setColumnOrder,
	})

	const columnSizeVars = useMemo(() => {
		if (!rest.columnResizeMode) return {}

    const headers = table.getFlatHeaders()
		const colSizes: { [key: string]: number } = {}
    for (let i = 0; i < headers.length; i++) {
      const header = headers[i]!
      colSizes[`--header-${header.id}-size`] = header.getSize()
      colSizes[`--col-${header.column.id}-size`] = header.column.getSize()
    }
    return colSizes
  }, [rest.columnResizeMode, table.getState().columnSizingInfo, table.getState().columnSizing])

	const getCommonPinningStyles = useCallback((column: Column<RowData>): CSSProperties => {
		const isPinned = column.getIsPinned()

		return {
			left: isPinned === 'left' ? `${column.getStart('left')}px` : undefined,
			right: isPinned === 'right' ? `${column.getAfter('right')}px` : undefined,
			position: isPinned ? 'sticky' : 'relative',
			width: column.getSize(),
			zIndex: isPinned ? 10 : 0,
		}
	}, [])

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
					<TableCell key={cell.id} className="text-center transition-colors group-hover:bg-accent" style={{...getCommonPinningStyles(cell.column)}}>
						{flexRender(cell.column.columnDef.cell, cell.getContext())}
					</TableCell>
				))}
			</TableRow>
		))
	} else {
		componentTableBody = (
			<TableRow>
				<TableCell className="h-4 text-center">
					No results
				</TableCell>
			</TableRow>
		)
	}

	return (
		<>
			<DndContext 
				collisionDetection={closestCenter}
				modifiers={[restrictToHorizontalAxis]}
				onDragEnd={handleDragEnd}
				sensors={sensors}>
					<div className="inline-block min-w-full align-middle table-wrapper h-full">
						<Table style={{...columnSizeVars, width: table.getTotalSize()}} className="caption-bottom text-sm border-separate border-spacing-0">
							<TableHeader>
								{table.getHeaderGroups().map(headerGroup => (
									<TableRow key={headerGroup.id}>
										<SortableContext items={columnOrder} strategy={horizontalListSortingStrategy}>
											{headerGroup.headers.map(header => <HeaderCell key={header.id} header={header} customStyle={{...getCommonPinningStyles(header.column)}} columnResizeMode={rest.columnResizeMode}/>)}
										</SortableContext>
									</TableRow>
								))}
							</TableHeader>
							<TableBody>{componentTableBody}</TableBody>
						</Table>
					</div>
			</DndContext>
			{rest.state?.pagination ? (
				<div className="flex items-center justify-end space-x-2 py-">
					<Button
						disabled={!rest.state?.pagination.pageIndex || isFetching}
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
						disabled={rest.data.length < rest.state?.pagination.pageSize || isFetching}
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
