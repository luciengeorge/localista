import {InformationCircleIcon, type HugeiconsProps} from '@hugeicons/react'
import React from 'react'
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {cn} from '~/utils/misc'
import {Button} from './ui/button'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from './ui/hybrid-tooltip'

interface NumericalMetricCardCardProps {
	title: string
	value?: string | number
	secondaryValue?: string | number
	icon?: React.FC<
		Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
	>
	className?: string
	infoText?: string
	onViewMore?: () => void
	viewMoreText?: string
	variant?: 'default' | 'compact'
}

export default function NumericalMetricCard({
	value,
	secondaryValue,
	title,
	icon,
	className,
	infoText,
	onViewMore,
	viewMoreText,
	variant = 'default',
}: NumericalMetricCardCardProps) {
	return (
		<Card
			className={cn(
				'flex flex-col justify-between rounded-md bg-background',
				className,
			)}
		>
			<CardHeader
				className={cn('flex flex-row items-center justify-between space-y-0', {
					'!p-3': variant === 'compact',
				})}
			>
				<CardTitle
					className={cn('text-sm font-medium', {
						'min-h-[2.5rem]': variant !== 'compact',
					})}
				>
					{title}
				</CardTitle>
				{icon
					? React.createElement(icon, {
							className: 'size-4',
						})
					: null}
			</CardHeader>
			<CardContent
				className={cn('relative', {
					'!p-3 !pt-0': variant === 'compact',
				})}
			>
				<div className={cn('text-2xl font-bold', {'opacity-50': !value})}>
					{value ?? 'No data'}
					{secondaryValue ? (
						<span className="text-base font-normal text-muted-foreground">
							{' '}
							({secondaryValue})
						</span>
					) : null}
				</div>
				<div className="w-full flex items-center px-2 absolute bottom-2 left-0 justify-end gap-x-3">
					{onViewMore ? (
						<Button type="button" variant="link" size="xs" onClick={onViewMore}>
							{viewMoreText ?? 'View more'}
						</Button>
					) : null}
					{infoText ? (
						<HybridTooltip>
							<HybridTooltipTrigger asChild className="p-0">
								<InformationCircleIcon className="size-4" />
							</HybridTooltipTrigger>
							<HybridTooltipContent className="max-w-64">
								{infoText}
							</HybridTooltipContent>
						</HybridTooltip>
					) : null}
				</div>
			</CardContent>
		</Card>
	)
}
