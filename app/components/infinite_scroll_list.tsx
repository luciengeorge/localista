import {Check, ChevronsUpDown} from 'lucide-react'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {Button} from '~/components/ui/button'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {cn} from '~/utils/misc/misc'
import {Spinner} from './spinner'

export function InfiniteScrollList({
	list,
	btnPlaceholder,
	inputPlaceholder = 'Search',
	itemsDisabled,
	hasMoreItems,
	defaultIndexSelected,
	isLoading,
	onLoadMore,
	onValueChange,
}: {
	list: Array<
		{value: string; label: string; cursorId?: string} & Record<string, unknown>
	>
	btnPlaceholder: string
	onLoadMore: () => Promise<void>
	hasMoreItems: boolean
	isLoading: boolean
	defaultIndexSelected?: number | string
	itemsDisabled?: Set<string>
	inputPlaceholder?: string
	onValueChange?: (
		newValue: (typeof list)[number],
		oldValue: (typeof list)[number] | null,
	) => void
}) {
	const [open, setOpen] = useState<boolean>(false)
	const [search, setSearch] = useState<string>('')
	const [itemSelectedIndex, setItemSelectedIndex] = useState<null | number>(
		null,
	)

	const containerRef = useRef<HTMLDivElement>(null)
	const debounceRef = useRef<NodeJS.Timeout | null>(null)
	const loadingRef = useRef<boolean>(false)

	const onSelect = (itemIndex: number) => {
		setItemSelectedIndex(itemIndex)
		if (onValueChange) {
			onValueChange(
				list[itemIndex],
				itemSelectedIndex !== null ? list[itemSelectedIndex] : null,
			)
		}

		setOpen(false)
	}

	const btnContent = useMemo(() => {
		if (typeof itemSelectedIndex === 'number')
			return list[itemSelectedIndex].label
		if (typeof defaultIndexSelected === 'string') return defaultIndexSelected
		return btnPlaceholder
	}, [defaultIndexSelected, itemSelectedIndex, list, btnPlaceholder])

	const handleScroll = useCallback(async () => {
		if (
			loadingRef.current ||
			!hasMoreItems ||
			!containerRef.current ||
			search.length
		)
			return

		const {scrollHeight, scrollTop, clientHeight} = containerRef.current

		if (scrollHeight - scrollTop <= clientHeight + 50) {
			if (debounceRef.current) {
				clearTimeout(debounceRef.current)
			}

			debounceRef.current = setTimeout(async () => {
				if (loadingRef.current || !hasMoreItems) return

				loadingRef.current = true

				try {
					await onLoadMore()
				} catch (error) {
				} finally {
					loadingRef.current = false
				}
			}, 300)
		}
	}, [hasMoreItems, onLoadMore, search])

	useEffect(() => {
		if (typeof defaultIndexSelected === 'number') {
			setItemSelectedIndex(defaultIndexSelected)
		}

		return () => {
			if (debounceRef.current) {
				clearTimeout(debounceRef.current)
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [defaultIndexSelected])

	return (
		<Popover open={open} onOpenChange={setOpen} modal={true}>
			<PopoverTrigger asChild>
				<Button
					variant="default"
					role="combobox"
					aria-expanded={open}
					className="justify-between w-full"
				>
					<span
						className={cn(
							'truncate',
							defaultIndexSelected === undefined && 'text-muted-foreground',
						)}
					>
						{btnContent}
					</span>
					<ChevronsUpDown className="opacity-50 h-4 w-4" />
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-full p-0" align="start">
				<Command>
					<CommandInput
						placeholder={inputPlaceholder}
						className={cn('h-9')}
						value={search}
						onValueChange={setSearch}
					/>
					<div
						ref={containerRef}
						className="max-h-60 overflow-auto relative"
						onScroll={handleScroll}
					>
						<CommandList>
							<CommandEmpty>No items found..</CommandEmpty>
							<CommandGroup>
								{list.map((item, index) => (
									<CommandItem
										key={`${item.value}-${index}`}
										value={item.value}
										disabled={
											itemsDisabled ? itemsDisabled.has(item.value) : false
										}
										onSelect={() => onSelect(index)}
									>
										{item.label}
										<Check
											className={cn(
												'ml-auto',
												itemSelectedIndex === index
													? 'opacity-100'
													: 'opacity-0',
											)}
										/>
									</CommandItem>
								))}
							</CommandGroup>
						</CommandList>
					</div>
					{isLoading ? (
						<div className="absolute bottom-0 left-0 right-0 top-0 flex inset-0 justify-center items-center bg-background/80 p-2">
							<Spinner className="h-6 w-6 text-foreground" active={true} />
						</div>
					) : null}
					{!hasMoreItems && list.length > 0 && (
						<div className="text-center py-2 text-sm text-muted-foreground">
							No more items to load
						</div>
					)}
				</Command>
			</PopoverContent>
		</Popover>
	)
}
