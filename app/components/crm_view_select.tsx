import {
	CRM_VIEW_COOKIE_KEY,
	CRM_VIEW_COOKIE_MAX_AGE,
	ViewSchema,
} from '@/utils/cookies/crmView'
import {useCallback} from 'react'
import {type z} from 'zod'
import {cn} from '../utils/misc/misc'
import {Button} from './ui/button'

type ViewOption = z.infer<typeof ViewSchema>
interface ViewSelectProps {
	view: ViewOption
	onViewChange: (view: ViewOption) => void
}

export function CRMViewSelect({view, onViewChange}: ViewSelectProps) {
	const handleViewChange = useCallback(
		(value: string) => {
			document.cookie = `${CRM_VIEW_COOKIE_KEY}=${value}; path=/; max-age=${CRM_VIEW_COOKIE_MAX_AGE}`
			const parsedValue = ViewSchema.safeParse(value)
			if (parsedValue.success) {
				onViewChange(parsedValue.data)
			} else {
				onViewChange(ViewSchema.Values.list)
			}
		},
		[onViewChange],
	)

	return (
		<div className="flex items-center gap-x-2">
			<Button
				type="button"
				onClick={() => handleViewChange(ViewSchema.Values.grid)}
				variant="unset"
				className={cn(
					'relative px-0 pb-2 font-heading normal-case transition-all after:absolute after:bottom-0 after:left-0 after:block after:h-[2px] after:w-full after:bg-transparent after:transition-all hover:text-inherit hover:opacity-85',
					view === ViewSchema.Values.grid ? 'after:bg-foreground/50' : '',
				)}
			>
				Card View
			</Button>
			<Button
				type="button"
				onClick={() => handleViewChange(ViewSchema.Values.list)}
				variant="unset"
				className={cn(
					'relative px-0 pb-2 font-heading normal-case transition-all after:absolute after:bottom-0 after:left-0 after:block after:h-[2px] after:w-full after:bg-transparent after:transition-all hover:text-inherit hover:opacity-85',
					view === ViewSchema.Values.list ? 'after:bg-foreground/50' : '',
				)}
			>
				List View
			</Button>
		</div>
		// <ToggleGroup
		// 	type="single"
		// 	className="shrink-0 rounded-lg border"
		// 	value={view}
		// 	onValueChange={handleViewChange}
		// >
		// 	<Tooltip>
		// 		<TooltipTrigger asChild>
		// 			<ToggleGroupItem
		// 				value={ViewSchema.Values.grid}
		// 				className={cn({
		// 					'bg-secondary-100': view === ViewSchema.Values.grid,
		// 				})}
		// 			>
		// 				<LayoutGridIcon />
		// 			</ToggleGroupItem>
		// 		</TooltipTrigger>
		// 		<TooltipContent>Card view</TooltipContent>
		// 	</Tooltip>

		// 	<Tooltip>
		// 		<TooltipTrigger asChild>
		// 			<ToggleGroupItem
		// 				value={ViewSchema.Values.list}
		// 				className={cn({
		// 					'bg-secondary-100': view === ViewSchema.Values.list,
		// 				})}
		// 			>
		// 				<ListViewIcon />
		// 			</ToggleGroupItem>
		// 		</TooltipTrigger>
		// 		<TooltipContent>List view</TooltipContent>
		// 	</Tooltip>
		// </ToggleGroup>
	)
}
