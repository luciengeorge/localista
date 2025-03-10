import {Alert01Icon, InformationCircleIcon} from '@hugeicons/react'
import {cn} from '~/utils/misc'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from './hybrid-tooltip'

interface HintTooltipProps {
	variant?: 'info' | 'warning' | 'destructive'
	className?: string
	text: string
}

export default function HintTooltip({
	text,
	className,
	variant = 'info',
}: HintTooltipProps) {
	return (
		<HybridTooltip>
			<HybridTooltipTrigger
				className={cn(
					'p-2 rounded-md',
					{
						'data-[state=open]:bg-accent': variant === 'info',
						'data-[state=open]:bg-warning-50': variant === 'warning',
						'data-[state=open]:bg-destructive-50': variant === 'destructive',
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
