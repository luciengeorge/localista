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
import {cn} from '@/utils/misc/misc'
import pluralize from 'pluralize'
import {
	Customized,
	Label,
	LabelList,
	Pie,
	PieChart,
	ResponsiveContainer,
	Text,
} from 'recharts'
import {TruncatedText} from './truncated_text'
import {ScrollArea} from './ui/scroll-area'
interface PieChartDataItem {
	label?: string
	fill?: string
	[key: string]: string | number | undefined
}

type PieChartDataItemWithName = PieChartDataItem & {name: string}
type PieChartDataItemWithCount = PieChartDataItem & {count: number}
type PieChartDataItemWithNameAndCount = PieChartDataItemWithName & {
	name: string
	count: number
}

interface BasePieChartProps {
	title?: string
	description?: string
	className?: string
	countName?: string
	showLegend?: boolean
	legendLimit?: number
}

type PieChartProps =
	| (BasePieChartProps & {
			nameKey: string
			countKey: string
			data: PieChartDataItem[]
	  })
	| (BasePieChartProps & {
			nameKey: string
			countKey?: never
			data: PieChartDataItemWithCount[]
	  })
	| (BasePieChartProps & {
			nameKey?: never
			countKey: string
			data: PieChartDataItemWithName[]
	  })
	| (BasePieChartProps & {
			nameKey?: never
			countKey?: never
			data: PieChartDataItemWithNameAndCount[]
	  })

export default function PieChartCard({
	title,
	description,
	nameKey,
	countKey,
	countName,
	className,
	data,
	showLegend,
	legendLimit,
}: PieChartProps) {
	const chartConfig = data.reduce<Record<string, {label: string}>>(
		(acc, curr) => {
			if (nameKey) {
				const nameKeySafe = nameKey as keyof typeof curr
				acc[curr[nameKeySafe] as string] = {
					label: curr.label ?? (curr[nameKeySafe] as string),
				}
			} else {
				acc[curr.name!] = {
					label: curr.label ?? (curr.name as string),
				}
			}
			return acc
		},
		{},
	)
	return (
		<Card className={cn('flex flex-col rounded-md bg-background', className)}>
			<CardHeader>
				{title ? <CardTitle>{title}</CardTitle> : null}
				{description ? <CardDescription>{description}</CardDescription> : null}
			</CardHeader>
			<CardContent className="flex grow flex-col pb-0 lg:flex-row lg:items-start">
				{showLegend ? (
					<ScrollArea
						className="order-2 shrink-0 self-center max-lg:my-4 lg:order-first lg:self-end"
						viewPortClassName="overflow-auto max-h-[200px] lg:max-h-[400px]"
					>
						<div className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap">
							{data
								.sort((a, b) => {
									const aCount = (
										countKey ? a[countKey as keyof typeof a] : a.count
									) as number
									const bCount = (
										countKey ? b[countKey as keyof typeof b] : b.count
									) as number
									return bCount - aCount
								})
								.filter(item => {
									const label = (item.label ??
										item[nameKey as keyof typeof item] ??
										item.name) as string | undefined
									return (
										label &&
										label.toLowerCase().replaceAll(' ', '') !== 'nodata'
									)
								})
								.slice(0, legendLimit)
								.map((item, index) => {
									const label = (item.label ??
										item[nameKey as keyof typeof item] ??
										item.name) as string
									return (
										<div key={index} className="flex items-center gap-1">
											<div
												className="size-2 flex-shrink-0 rounded-[2px]"
												style={{backgroundColor: item.fill}}
											/>
											<TruncatedText
												className="c-text-inherit whitespace-nowrap !text-xs font-medium"
												text={label}
												maxLength={15}
											/>
										</div>
									)
								})}
						</div>
					</ScrollArea>
				) : null}
				<ResponsiveContainer width="100%">
					<ChartContainer
						config={chartConfig}
						className="mx-auto aspect-square min-h-[250px] [&_.recharts-pie-label-line]:stroke-[2px] [&_.recharts-pie-label-text]:fill-foreground"
					>
						<PieChart className="flex flex-row items-center">
							<ChartTooltip
								cursor={false}
								content={<ChartTooltipContent hideLabel />}
							/>

							<Pie
								data={data}
								dataKey={countKey ?? 'count'}
								nameKey={nameKey ?? 'name'}
								label
								innerRadius="50%"
								strokeWidth={5}
							>
								<LabelList
									dataKey={countKey ?? 'count'}
									className="fill-foreground"
									stroke="none"
									fontSize={12}
									formatter={(value: keyof typeof chartConfig) =>
										chartConfig[value]?.label
									}
								/>
								<Label
									content={({viewBox}) => {
										if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
											return (
												<text
													x={viewBox.cx}
													y={viewBox.cy}
													textAnchor="middle"
													dominantBaseline="middle"
												>
													<tspan
														x={viewBox.cx}
														y={viewBox.cy}
														className="fill-foreground text-3xl font-bold"
													>
														{data.reduce((acc, curr) => {
															const count = countKey
																? curr[countKey as keyof typeof curr]
																: curr.count

															return (
																acc + (typeof count === 'number' ? count : 0)
															)
														}, 0)}
													</tspan>
													<tspan
														x={viewBox.cx}
														y={(viewBox.cy || 0) + 24}
														className="fill-muted-foreground"
													>
														{countName
															? pluralize(countName, data.length)
															: 'Total'}
													</tspan>
												</text>
											)
										}
									}}
								/>
							</Pie>
							<Customized
								component={() => {
									return data.length === 0 ? (
										<Text
											style={{transform: `translate(50%, 50%)`}}
											x={0}
											textAnchor="middle"
											verticalAnchor="middle"
											fontSize={14}
										>
											No data available
										</Text>
									) : null
								}}
							/>
						</PieChart>
					</ChartContainer>
				</ResponsiveContainer>
			</CardContent>
		</Card>
	)
}
