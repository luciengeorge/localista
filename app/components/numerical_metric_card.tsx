import {InformationCircleIcon, type HugeiconsProps} from '@hugeicons/react'
import React from 'react'
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {cn} from '~/utils/misc'
import {Button} from './ui/button'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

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
}: NumericalMetricCardCardProps) {
	return (
		<Card
			className={cn(
				'flex flex-col justify-between rounded-md bg-background',
				className,
			)}
		>
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<CardTitle className="text-sm font-medium min-h-[2.5rem]">
					{title}
				</CardTitle>
				{icon
					? React.createElement(icon, {
							className: 'size-4',
						})
					: null}
			</CardHeader>
			<CardContent className="relative">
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
						<Tooltip>
							<TooltipTrigger asChild className="p-0">
								<InformationCircleIcon className="size-4" />
							</TooltipTrigger>
							<TooltipContent className="max-w-64">{infoText}</TooltipContent>
						</Tooltip>
					) : null}
				</div>
			</CardContent>
		</Card>
	)
}
