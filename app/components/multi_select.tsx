import TickMarkIcon from "@/components/icons/tick-mark-icon";
import XMarkIcon from '@/components/icons/x-mark-icon'
import {cn} from '@/utils/misc/misc'
import * as React from 'react'

import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '@/components/ui/command'
import {Popover, PopoverContent, PopoverTrigger} from '@/components/ui/popover'
import {UnfoldMoreIcon} from '@hugeicons/react'

export type OptionType = {
	label: string
	value: string
}

interface MultiSelectProps {
	options: OptionType[]
	selected: string[]
	onChange: React.Dispatch<React.SetStateAction<string[]>>
	className?: string
}

function MultiSelect({
	options,
	selected,
	onChange,
	className,
	...props
}: MultiSelectProps) {
	const [open, setOpen] = React.useState(false)

	const handleUnselect = (item: string) => {
		onChange(selected.filter(i => i !== item))
	}

	return (
		<Popover open={open} onOpenChange={setOpen} {...props}>
			<PopoverTrigger asChild>
				<Button
					variant="outline"
					role="combobox"
					aria-expanded={open}
					className={cn(
						'flex min-h-9 h-auto w-56 rounded-md border border-input bg-accent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 justify-between gap-2',
					)}
					onClick={() => setOpen(!open)}
				>
					<div className="flex gap-1 flex-wrap">
						{selected.map(item => (
							<Badge
								variant="secondary"
								key={item}
								onClick={() => handleUnselect(item)}
							>
								{item}
								<button
									type="button"
									className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
									onKeyDown={e => {
										if (e.key === 'Enter') {
											handleUnselect(item)
										}
									}}
									onMouseDown={e => {
										e.preventDefault()
										e.stopPropagation()
									}}
									onClick={() => handleUnselect(item)}
								>
									<XMarkIcon className="h-3 w-3 text-muted-foreground hover:text-foreground" />
									<span className="sr-only">close</span>
								</button>
							</Badge>
						))}
					</div>
					<UnfoldMoreIcon className="h-4 w-4 text-muted-foreground shrink-0 opacity-50" />
				</Button>
			</PopoverTrigger>
			<PopoverContent className="p-0 w-[var(--radix-popover-trigger-width)]">
				<Command className={className}>
					<CommandInput placeholder="Search ..." />
					<CommandList>
						<CommandEmpty>No item found.</CommandEmpty>
						<CommandGroup className="max-h-64 overflow-auto">
							{options.map(option => (
								<CommandItem
									key={option.value}
									onSelect={() => {
										onChange(
											selected.includes(option.value)
												? selected.filter(item => item !== option.value)
												: [...selected, option.value],
										)
										setOpen(true)
									}}
								>
									<TickMarkIcon
										className={cn(
											'mr-2 h-4 w-4',
											selected.includes(option.value)
												? 'opacity-100'
												: 'opacity-0',
										)}
									/>
									{option.label}
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	)
}

export {MultiSelect}
