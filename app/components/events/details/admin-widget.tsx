import {BrushIcon, File01Icon, Settings02Icon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {getContrastingColor} from '~/utils/misc/colors'
import {cn} from '~/utils/misc/misc'
import {Badge} from '../../ui/badge'
import {Button, buttonVariants} from '../../ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '../../ui/dropdown-menu'
import {Tooltip, TooltipContent, TooltipTrigger} from '../../ui/tooltip'
import {type EventProps} from './details'

interface AdminWidgetProps {
	event: EventProps
	eventConfig?: PreviewEventConfig | null
	setConfigFormOpen?: (open: boolean) => void
}

export default function AdminWidget({
	event,
	eventConfig,
	setConfigFormOpen,
}: AdminWidgetProps) {
	return (
		<>
			<Badge
				className="w-fit"
				variant={
					event.cancelledAt
						? 'destructive'
						: event.draft
							? 'secondary'
							: 'success'
				}
			>
				{event.cancelledAt ? 'cancelled' : event.draft ? 'draft' : 'live'}
			</Badge>
			<DropdownMenu>
				<Tooltip>
					<TooltipTrigger asChild>
						<DropdownMenuTrigger
							className={cn(
								buttonVariants({
									variant: 'ghost',
									size: 'icon',
								}),
								'!ring-0',
							)}
							asChild
						>
							<Button
								type="button"
								variant="unset"
								size="unset"
								className="size-5"
								style={{
									color: eventConfig?.bgColor
										? getContrastingColor(eventConfig.bgColor)
										: '',
								}}
							>
								{' '}
								<Settings02Icon
									className="size-5"
									style={{
										color: eventConfig?.bgColor
											? getContrastingColor(eventConfig.bgColor)
											: '',
									}}
								/>
							</Button>
						</DropdownMenuTrigger>
					</TooltipTrigger>
					<TooltipContent>Options</TooltipContent>
				</Tooltip>
				<DropdownMenuContent align="end">
					<DropdownMenuItem
						className="gap-2"
						onClick={() => setConfigFormOpen?.(true)}
					>
						<BrushIcon className="size-4 group-hover:!text-[#44BCFF]" />
						<span className="group-hover:bg-gradient-to-r from-[#44BCFF] via-[#FF44EC] to-[#FF675E] bg-clip-text group-hover:text-transparent">
							Customise theme
						</span>
					</DropdownMenuItem>
					<DropdownMenuItem asChild>
						<Link
							to={`/events/${event.id}/pages`}
							className="w-full flex items-center gap-2"
						>
							<File01Icon className="size-4" />
							<span>Manage pages</span>
						</Link>
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</>
	)
}
