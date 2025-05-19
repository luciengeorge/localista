import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from '@/components/ui/chart'
import {useIsMobile} from '@/hooks/use-mobile'
import {cn} from '@/utils/misc/misc'
import {Link} from 'react-router'
import {
	Bar,
	BarChart,
	CartesianGrid,
	Customized,
	LabelList,
	ResponsiveContainer,
	Text,
	XAxis,
	YAxis,
} from 'recharts'
import {TruncatedText} from './truncated_text'
import {ScrollArea} from './ui/scroll-area'
interface BarChartDataItem {
	label?: string
	linkTo?: string
	description?: string
	[key: string]: string | number | undefined
}

type BarChartDataItemWithName = BarChartDataItem & {name: string}
type BarChartDataItemWithCount = BarChartDataItem & {count: number}
type BarChartDataItemWithNameAndCount = BarChartDataItemWithName & {
	name: string
	count: number
}

interface BaseBarChartCardProps {
	title: string
	description?: string
	className?: string
	countName?: string
	innerBarLabelKey?: string
	showBarCountLabel?: boolean
}

type BarChartCardProps =
	| (BaseBarChartCardProps & {
			nameKey: string
			countKey: string
			data: BarChartDataItem[]
	  })
	| (BaseBarChartCardProps & {
			nameKey: string
			countKey?: never
			data: BarChartDataItemWithCount[]
	  })
	| (BaseBarChartCardProps & {
			nameKey?: never
			countKey: string
			data: BarChartDataItemWithName[]
	  })
	| (BaseBarChartCardProps & {
			nameKey?: never
			countKey?: never
			data: BarChartDataItemWithNameAndCount[]
	  })

export default function BarChartCard({
	title,
	description,
	nameKey,
	countKey,
	countName,
	className,
	data,
	innerBarLabelKey,
	showBarCountLabel,
}: BarChartCardProps) {
	function getItemLabel(item: BarChartDataItem) {
		return (item.label ??
			item[nameKey as keyof typeof item] ??
			item.name) as string
	}
	const isMobile = useIsMobile()

	return (
		<Card className={cn('flex flex-col bg-background rounded-md', className)}>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				{description ? <CardDescription>{description}</CardDescription> : null}
			</CardHeader>
			<CardContent className="grow grid grid-cols-1 lg:grid-cols-3 gap-y-4">
				{data.length > 0 ? (
					<>
						<div className="space-y-2 max-h-96 overflow-y-auto col-span-1">
							{data.slice(0, 3).map((item, index) => (
								<div
									key={item[nameKey as keyof typeof item] ?? item.name}
									className="relative group flex items-center font-body bg-accent border !text-foreground hover:bg-secondary-100 rounded-md p-2"
								>
									{item.linkTo ? (
										<Link
											to={item.linkTo}
											target="_blank"
											rel="noreferrer"
											className="absolute w-full h-full top-0 left-0"
										>
											<span className="sr-only">See more</span>
										</Link>
									) : null}
									<div className="flex w-full items-center justify-between gap-x-2">
										<div>
											<TruncatedText
												className="relative z-10 font-heading text-inherit !text-sm !font-medium leading-none"
												text={getItemLabel(item)}
											/>

											{item.description ? (
												<p className="text-xs text-muted-foreground font-normal font-body !normal-case">
													{item.description}
												</p>
											) : null}
										</div>
										<span>
											{index === 0
												? '🥇'
												: index === 1
													? '🥈'
													: index === 2
														? '🥉'
														: null}
										</span>
									</div>
								</div>
							))}
						</div>
						<ScrollArea className="lg:col-span-2 w-full" dir="ltr">
							<ResponsiveContainer
								width={isMobile ? '200%' : '100%'}
								className="min-h-[300px]"
							>
								<ChartContainer
									config={{
										[countKey ?? 'count']: {
											label: countName ?? 'Count',
											color: 'hsl(var(--secondary-100))',
										},
									}}
								>
									<BarChart
										data={data}
										className="overflow-visible"
										margin={
											showBarCountLabel
												? {
														top: 20,
													}
												: {}
										}
									>
										<CartesianGrid vertical={false} />
										<XAxis
											dataKey={nameKey ?? 'name'}
											stroke="#292929"
											fontSize={12}
											tickLine={false}
											axisLine={false}
											className="!font-heading"
											padding={{left: 0, right: 20}}
											tickFormatter={value =>
												value.length <= 5 ? value : `${value.slice(0, 4)}...`
											}
										/>
										<YAxis
											stroke="#292929"
											fontSize={12}
											tickLine={false}
											axisLine={false}
											interval="preserveStartEnd"
											allowDecimals={false}
											domain={
												data.length === 0
													? undefined
													: [
															0,
															data.reduce((max, item) => {
																const count = countKey
																	? item[countKey as keyof typeof item]
																	: item.count

																return Math.max(
																	max,
																	typeof count === 'number' ? count : 0,
																)
															}, 0),
														]
											}
										/>
										<ChartTooltip content={<ChartTooltipContent />} />
										<Bar
											dataKey={countKey ?? 'count'}
											radius={[4, 4, 0, 0]}
											maxBarSize={70}
										>
											{innerBarLabelKey ? (
												<LabelList
													dataKey={innerBarLabelKey}
													position="center"
													className="hidden xl:block fill-white/75"
													fontSize={12}
												/>
											) : null}
											{showBarCountLabel ? (
												<LabelList
													position="top"
													offset={4}
													className="fill-foreground"
													fontSize={12}
												/>
											) : null}
										</Bar>
										<Customized
											component={() => {
												return data.length === 0 ? (
													<Text
														style={{transform: `translate(50%, 50%)`}}
														x={0}
														textAnchor="middle"
														verticalAnchor="middle"
														fontSize={14}
														suppressHydrationWarning
													>
														No data available
													</Text>
												) : null
											}}
										/>
									</BarChart>
								</ChartContainer>
							</ResponsiveContainer>
						</ScrollArea>
					</>
				) : (
					<div className="flex items-center justify-center w-full h-full col-span-3 min-h-[300px]">
						<p className="text-muted-foreground">No data available</p>
					</div>
				)}
			</CardContent>
		</Card>
	)
}
