import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {cn} from '~/utils/misc'

interface BarChartCardProps {
	title: string
	className?: string
}

export default function PieChartCard({title, className}: BarChartCardProps) {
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
			</CardHeader>
			<CardContent className="relative">{/* WIP */}</CardContent>
		</Card>
	)
}
