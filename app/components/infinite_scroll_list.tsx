import {Check, ChevronsUpDown} from 'lucide-react'
import {useCallback, useEffect, useRef, useState} from 'react'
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
	onLoadMore,
	onValueChange,
}: {
	list: Array<
		{value: string; label: string; cursorId?: string} & Record<string, unknown>
	>
	btnPlaceholder: string
	onLoadMore: () => Promise<void>
	hasMoreItems: boolean
	defaultIndexSelected?: number
	itemsDisabled?: Set<string>
	inputPlaceholder?: string
	onValueChange?: (
		newValue: (typeof list)[number],
		oldValue: (typeof list)[number] | null,
	) => void
}) {
	const [open, setOpen] = useState<boolean>(false)
	const [itemSelectedIndex, setItemSelectedIndex] = useState<null | number>(
		null,
	)
	const [loading, setIsLoading] = useState<boolean>(false)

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

	const handleScroll = useCallback(async () => {
		if (loadingRef.current || !hasMoreItems || !containerRef.current) return

		const {scrollHeight, scrollTop, clientHeight} = containerRef.current

		if (scrollHeight - scrollTop <= clientHeight + 50) {
			if (debounceRef.current) {
				clearTimeout(debounceRef.current)
			}

			debounceRef.current = setTimeout(async () => {
				if (loadingRef.current || !hasMoreItems) return

				loadingRef.current = true
				setIsLoading(true)

				try {
					await onLoadMore()
				} catch (error) {
					console.error(error)
				} finally {
					loadingRef.current = false
					setIsLoading(false)
				}
			}, 300)
		}
	}, [hasMoreItems, onLoadMore])

	useEffect(() => {
		if (defaultIndexSelected !== undefined) {
			setItemSelectedIndex(defaultIndexSelected)
		}

		return () => {
			if (debounceRef.current) {
				clearTimeout(debounceRef.current)
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	return (
		<Popover open={open} onOpenChange={setOpen} modal={true}>
			<PopoverTrigger asChild>
				<Button
					variant="default"
					role="combobox"
					aria-expanded={open}
					className={cn(
						'justify-between w-full',
						!itemSelectedIndex && 'text-muted-foreground',
					)}
				>
					<span className="truncate">
						{itemSelectedIndex !== null
							? list[itemSelectedIndex].label
							: btnPlaceholder}
					</span>
					<ChevronsUpDown className="opacity-50 h-4 w-4" />
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-full p-0" align="start">
				<Command value={'test'}>
					<CommandInput placeholder={inputPlaceholder} className={cn('h-9')} />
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
					{loading ? (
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
