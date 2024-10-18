import {RulerIcon, Tick02Icon} from '@hugeicons/react'
import {useState} from 'react'
import {
	Command,
	CommandGroup,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {cn} from '~/utils/misc'

const fontSizes = ['smaller', 'normal', 'larger']

interface Props {
	value: string
	onValueChange: (newValue: string) => void
}

export default function FontSizeSelect({value, onValueChange}: Props) {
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
							{fontSizes.map(size => (
								<CommandItem
									key={size}
									value={size}
									onSelect={() => onValueChange(size)}
								>
									<Tick02Icon
										className={cn(
											'mr-2 h-4 w-4',
											value === size ? 'opacity-100' : 'opacity-0',
										)}
									/>
									<span
										className={cn({
											'text-xs': size === 'smaller',
											'text-base': size === 'larger',
											'text-sm': size !== 'smaller' && size !== 'larger',
										})}
									>
										{size[0].toUpperCase() + size.substring(1)}
									</span>
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	)
}
