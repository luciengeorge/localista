import {cn} from '@/utils/misc/misc'
import {Alert01Icon, InformationCircleIcon} from '@hugeicons/react'
import {useState} from 'react'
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
					'rounded-md p-2',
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
					'bg-warning-200 text-warning-800': variant === 'warning',
					'bg-destructive-200 text-destructive-800': variant === 'destructive',
				})}
			>
				{text}
			</HybridTooltipContent>
		</HybridTooltip>
	)
}
