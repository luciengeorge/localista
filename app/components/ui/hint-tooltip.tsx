import {Alert01Icon, InformationCircleIcon} from '@hugeicons/react'
import {useState} from 'react'
import {cn} from '~/utils/misc'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from './hybrid-tooltip'

interface HintTooltipProps {
	text: string
	variant?: 'info' | 'warning' | 'destructive'
	className?: string
}

export default function HintTooltip({
	text,
	variant = 'info',
	className,
}: HintTooltipProps) {
	const [open, setOpen] = useState(false)

	return (
		<HybridTooltip onOpenChange={setOpen}>
			<HybridTooltipTrigger
				className={cn(
					'p-2 rounded-md',
					{
						'bg-muted/25': variant === 'info' && open,
						'bg-warning-50': variant === 'warning' && open,
						'bg-destructive-50': variant === 'destructive' && open,
					},
					className,
				)}
			>
				{variant === 'warning' ? (
					<Alert01Icon className="size-4 text-warning" />
				) : variant === 'destructive' ? (
					<Alert01Icon className="size-4 text-destructive" />
				) : (
					<InformationCircleIcon className="size-4 text-muted-foreground" />
				)}
			</HybridTooltipTrigger>
			<HybridTooltipContent
				className={cn({
					'text-warning-800 bg-warning-200/75': variant === 'warning',
					'text-destructive-800 bg-destructive-200/75':
						variant === 'destructive',
				})}
			>
				{text}
			</HybridTooltipContent>
		</HybridTooltip>
	)
}
