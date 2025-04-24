import pluralize from 'pluralize'
import {useState} from 'react'
import {Link} from 'react-router'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {ScrollArea} from '~/components/ui/scroll-area'
import {cn} from '~/utils/misc/misc'
import {Badge} from './badge'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogTitle,
} from './responsive-dialog'

export type ListOption = {
	value: string
	group?: string
	label?: string
	labelClassName?: string
	description?: string
	link?: {
		to: string
		newTab?: boolean
	}
	badge?: {
		label: string
		className?: string
	}
}

interface SearchableListDialogProps {
	title?: string
	description?: string
	options: ListOption[]
	optionNoun?: string
	open?: boolean
	setOpen?: (newValue: boolean) => void
	searchPlaceholder?: string
}

function ListOptionItem({option}: {option: ListOption}) {
	return option.link ? (
		<CommandItem
			value={option.value}
			onSelect={() => null}
			className="w-full flex items-center justify-between gap-x-3 grow border border-transparent hover:shadow-md hover:border-border cursor-pointer"
			asChild
		>
			<Link
				to={option.link.to}
				target={option.link.newTab ? '_blank' : undefined}
				rel={option.link.newTab ? 'noreferrer' : undefined}
			>
				<span className={option.labelClassName}>
					{option.label || option.value}
				</span>
				<div className="flex items-center gap-x-3 pr-3">
					{option.badge ? (
						<Badge size="sm" className={option.badge.className}>
							{option.badge.label}
						</Badge>
					) : null}
				</div>
			</Link>
		</CommandItem>
	) : (
		<CommandItem
			value={option.value}
			onSelect={() => null}
			className="w-full flex items-center justify-between gap-x-3 grow border border-transparent hover:shadow-md hover:border-border"
		>
			<span className={option.labelClassName}>
				{option.label || option.value}
			</span>
			<div className="flex items-center gap-x-3 pr-3">
				{option.badge ? (
					<Badge size="sm" className={option.badge.className}>
						{option.badge.label}
					</Badge>
				) : null}
			</div>
		</CommandItem>
	)
}

export default function SearchableListDialog({
	title,
	description,
	open,
	setOpen,
	options,
	optionNoun,
	searchPlaceholder,
}: SearchableListDialogProps) {
	const [queryValue, setQueryValue] = useState('')
	const filteredOptions = options.filter(
		option =>
			option.value.toLowerCase().includes(queryValue.toLowerCase()) ||
			option.label?.toLowerCase().includes(queryValue.toLowerCase()),
	)
	const groupedOptions = filteredOptions.reduce<Record<string, ListOption[]>>(
		(acc, option) => {
			const groupKey = option.group ?? 'Ungrouped'
			if (!acc[groupKey]) {
				acc[groupKey] = [option]
			} else {
				acc[groupKey].push(option)
			}
			return acc
		},
		{},
	)

	return (
		<ResponsiveDialog open={open} onOpenChange={setOpen} modal={true}>
			<ResponsiveDialogContent>
				{title ? <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle> : null}
				{description ? (
					<ResponsiveDialogDescription>
						{description}
					</ResponsiveDialogDescription>
				) : null}
				<Command shouldFilter={false} className="p-0 shadow-md border">
					<CommandInput
						placeholder={
							searchPlaceholder ||
							`Search for ${optionNoun ? (['a', 'e', 'i', 'o', 'u'].includes(optionNoun[0]?.toLowerCase() ?? '') ? 'an' : 'a') : 'an'} ${optionNoun ? optionNoun.toLowerCase() : 'option'}`
						}
						onValueChange={value => setQueryValue(value)}
						className="bg-transparent"
					/>
					<CommandList className="p-0 overflow-auto">
						<ScrollArea viewPortClassName="max-h-[400px]" equalizePadding>
							{filteredOptions.length === 0 ? (
								<CommandEmpty>
									No{' '}
									{optionNoun
										? pluralize(optionNoun.toLowerCase(), 2)
										: 'options'}{' '}
									found.
								</CommandEmpty>
							) : (
								<>
									{Object.entries(groupedOptions).length > 1 ? (
										<>
											{Object.entries(groupedOptions)
												.sort((a, b) => {
													if (a[0] === 'Ungrouped') {
														return 1
													}
													if (b[0] === 'Ungrouped') {
														return -1
													}
													return a[0].localeCompare(b[0])
												})
												.map(([group, options], index) => (
													<CommandGroup
														key={group}
														className={cn({'border-t': index !== 0})}
													>
														{group !== 'Ungrouped' ? (
															<p className="text-xs text-border w-full text-center">
																{group}
															</p>
														) : null}
														{options.map(option => (
															<ListOptionItem
																key={option.value}
																option={option}
															/>
														))}
													</CommandGroup>
												))}
										</>
									) : (
										<CommandGroup>
											{filteredOptions.map(option => (
												<ListOptionItem key={option.value} option={option} />
											))}
										</CommandGroup>
									)}
								</>
							)}
						</ScrollArea>
					</CommandList>
				</Command>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
