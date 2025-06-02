import TickMarkIcon from "@/components/icons/tick-mark-icon";
import {
	Command,
	CommandGroup,
	CommandItem,
	CommandList,
} from '@/components/ui/command'
import {Popover, PopoverContent, PopoverTrigger} from '@/components/ui/popover'
import {type RelativeFontSizeValues} from '@/routes/events+/p.$id+'
import {cn} from '@/utils/misc/misc'
import {RulerIcon} from '@hugeicons/react'
import {useState} from 'react'

interface Props {
	value: string
	onValueChange: (newValue: string) => void
	valueOptions: RelativeFontSizeValues
}

export default function FontSizeSelect({
	value,
	onValueChange,
	valueOptions,
}: Props) {
	const [open, setOpen] = useState<boolean>(false)
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger className="w-[36px] h-auto aspect-square flex items-center justify-center rounded bg-white border border-secondary-200">
				<RulerIcon />
			</PopoverTrigger>
			<PopoverContent className="right-0 w-[250px]" align="end">
				<Command shouldFilter={false}>
					<CommandList className="w-full">
						<CommandGroup>
							{(
								Object.keys(valueOptions) as Array<keyof RelativeFontSizeValues>
							).map(size => (
								<CommandItem
									key={size}
									value={size}
									onSelect={() => onValueChange(size)}
								>
									<TickMarkIcon
										className={cn(
											'mr-2 h-4 w-4',
											value === size ? 'opacity-100' : 'opacity-0',
										)}
									/>
									<div
										className={cn('flex items-center w-full justify-between', {
											'text-xs': size === 'smaller',
											'text-base': size === 'larger',
											'text-sm': size !== 'smaller' && size !== 'larger',
										})}
									>
										<span>{size[0]?.toUpperCase() + size.substring(1)}</span>
										<span className="text-xs text-gray-500 mr-6">
											{valueOptions[size].toPX}px
										</span>
									</div>
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	)
}
