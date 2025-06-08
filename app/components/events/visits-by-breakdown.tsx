import PieChartCard from '@/components/pie_chart_card'
import {Button} from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {cn} from '@/utils/misc/misc'
import {PieChartIcon} from '@hugeicons/react'
import {useState} from 'react'

type PieChartData = {
	name: string
	count: number
	fill: string
}[]

interface VisitsByBreakdownProps {
	className?: string
	osChartData: PieChartData
	browserChartData: PieChartData
	deviceChartData: PieChartData
}

export default function VisitsByBreakdown({
	className,
	osChartData,
	browserChartData,
	deviceChartData,
}: VisitsByBreakdownProps) {
	type PieChartBreakdown = 'os' | 'browser' | 'device'
	const [pieChartBreakdown, setPieChartBreakdown] =
		useState<PieChartBreakdown>('os')

	return (
		<Card className={cn(className, 'relative rounded-lg bg-white')}>
			<CardHeader className="!pb-2">
				<CardTitle>Total Visit Breakdowns</CardTitle>
				<CardDescription>Compare visits by property</CardDescription>
				<PieChartIcon className="absolute right-3 top-3 size-6 text-muted-foreground" />
				<div className="mt-2 grid w-full grid-cols-3 gap-2">
					<Button
						type="button"
						variant="default"
						size="sm"
						onClick={() => setPieChartBreakdown('os')}
						className={cn({
							'!border-foreground bg-accent text-accent-foreground':
								pieChartBreakdown === 'os',
						})}
					>
						OS
					</Button>
					<Button
						type="button"
						variant="default"
						size="sm"
						onClick={() => setPieChartBreakdown('browser')}
						className={cn({
							'!border-foreground bg-accent text-accent-foreground':
								pieChartBreakdown === 'browser',
						})}
					>
						Browser
					</Button>
					<Button
						type="button"
						variant="default"
						size="sm"
						onClick={() => setPieChartBreakdown('device')}
						className={cn({
							'!border-foreground bg-accent text-accent-foreground':
								pieChartBreakdown === 'device',
						})}
					>
						Device
					</Button>
				</div>
			</CardHeader>
			<CardContent>
				{pieChartBreakdown === 'os' ? (
					<PieChartCard
						data={osChartData}
						className="col-span-1 bg-accent md:col-span-2"
						showLegend
						legendLimit={5}
					/>
				) : pieChartBreakdown === 'browser' ? (
					<PieChartCard
						data={browserChartData}
						className="col-span-1 bg-accent md:col-span-2"
						showLegend
						legendLimit={5}
					/>
				) : (
					<PieChartCard
						data={deviceChartData}
						className="col-span-1 bg-accent md:col-span-2"
						showLegend
						legendLimit={5}
					/>
				)}
			</CardContent>
		</Card>
	)
}
