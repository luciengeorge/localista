import {useCallback, useEffect, useRef, useState} from 'react'
import { Check, ChevronsUpDown } from "lucide-react" 
import { cn } from "~/utils/misc"
import { Button } from "~/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"

export function InfiniteScrollList({
	list,
	btnPlaceholder,
	inputPlaceholder,
	onLoadMore,
}: {
	list: Array<{value: string, label: string} & Record<string, unknown>>
	btnPlaceholder: string
	inputPlaceholder: string
	onLoadMore: () => Promise<boolean>
}) {
	const [open, setOpen] = useState<boolean>(false)
	const [itemSelectedIndex, setItemSelectedIndex] = useState<null | number>(null)
	const [loading, setIsLoading] = useState<boolean>(false);
	const [hasMoreItems, setHasMoreItems] = useState<boolean>(true);

	const containerRef = useRef<HTMLDivElement>(null);

	const onSelect = (itemIndex: number) => {
		setItemSelectedIndex(itemIndex)
	}

	const handleScroll = useCallback(async () => {
		if (!containerRef.current || loading || !hasMoreItems) return;
		
		const {scrollHeight, scrollTop, clientHeight} = containerRef.current

		if (scrollHeight - scrollTop <= clientHeight + 50) {
			setIsLoading(true);

			try {
				const hasMoreItems = await onLoadMore();
				setHasMoreItems(hasMoreItems);
			} catch(error) {

			} finally {
				setIsLoading(false);
			}
		}
	}, [])

	useEffect(() => {
		if (containerRef.current) {
			containerRef.current.addEventListener('scroll', handleScroll);
			return () => containerRef.current?.removeEventListener('scroll', handleScroll);
		}
	}, [handleScroll])

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button variant="default" role="combobox" aria-expanded={open} className={cn('justify-between', !setItemSelectedIndex && 'text-muted-foreground')}>
					{
						itemSelectedIndex ? list[itemSelectedIndex].label : btnPlaceholder
					}
					<ChevronsUpDown className="opacity-50 h-4 w-4" />
				</Button>
			</PopoverTrigger>
			<PopoverContent>
				<Command>
					<CommandInput placeholder={inputPlaceholder} className={cn('h-9')}/>
					<div ref={containerRef} className="max-h-60 overflow-auto relative">
						<CommandList>
							<CommandEmpty>No items found..</CommandEmpty>
							<CommandGroup>
								{
									list.map((item, index) => (
										<CommandItem key={item.value} value={item.value} onSelect={() => onSelect(index)}>
											{item.label}
											<Check
												className={cn(
													"ml-auto",
													itemSelectedIndex === index	
														? "opacity-100"
														: "opacity-0"
												)}
											/>
										</CommandItem>
									))
								}
							</CommandGroup>
						</CommandList>
					</div>
				</Command>
			</PopoverContent>
		</Popover>
	);
}

