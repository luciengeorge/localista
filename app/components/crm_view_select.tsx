import {ListViewIcon} from '@hugeicons/react'
import {LayoutGridIcon} from 'lucide-react'
import {useCallback} from 'react'
import {type z} from 'zod'
import {ToggleGroup, ToggleGroupItem} from '~/components/ui/toggle-group'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {
	CRM_VIEW_COOKIE_KEY,
	CRM_VIEW_COOKIE_MAX_AGE,
	ViewSchema,
} from '~/utils/cookies/crmView'
import {cn} from '~/utils/misc/misc'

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
		<ToggleGroup
			type="single"
			className="shrink-0 border rounded-lg"
			value={view}
			onValueChange={handleViewChange}
		>
			<Tooltip>
				<TooltipTrigger asChild>
					<ToggleGroupItem
						value={ViewSchema.Values.grid}
						className={cn({
							'bg-secondary-100': view === ViewSchema.Values.grid,
						})}
					>
						<LayoutGridIcon />
					</ToggleGroupItem>
				</TooltipTrigger>
				<TooltipContent>Grid view</TooltipContent>
			</Tooltip>

			<Tooltip>
				<TooltipTrigger asChild>
					<ToggleGroupItem
						value={ViewSchema.Values.list}
						className={cn({
							'bg-secondary-100': view === ViewSchema.Values.list,
						})}
					>
						<ListViewIcon />
					</ToggleGroupItem>
				</TooltipTrigger>
				<TooltipContent>List view</TooltipContent>
			</Tooltip>
		</ToggleGroup>
	)
}
