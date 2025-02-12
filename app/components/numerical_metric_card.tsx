import {type HugeiconsProps} from '@hugeicons/react'
import React from 'react'
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {cn} from '~/utils/misc'
import {Button} from './ui/button'

interface NumericalMetricCardCardProps {
	title: string
	value?: string | number
	secondaryValue?: string | number
	icon?: React.FC<
		Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
	>
	className?: string
	onViewMore?: () => void
	viewMoreText?: string
}

export default function NumericalMetricCard({
	value,
	secondaryValue,
	title,
	icon,
	className,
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
				<div className="text-2xl font-bold">
					{value ?? 'N/A'}
					{secondaryValue ? (
						<span className="text-base font-normal text-muted-foreground">
							{' '}
							({secondaryValue})
						</span>
					) : null}
				</div>
				{onViewMore ? (
					<Button
						type="button"
						variant="link"
						size="xs"
						onClick={onViewMore}
						className="absolute bottom-2 right-2"
					>
						{viewMoreText ?? 'View more'}
					</Button>
				) : null}
			</CardContent>
		</Card>
	)
}
