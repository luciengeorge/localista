import {countries} from 'countries-list'
import {Globe} from 'lucide-react'
import {useState} from 'react'
import ReactCountryFlag from 'react-country-flag'
import {Bar, BarChart, Rectangle, XAxis} from 'recharts'
import {Button} from '~/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '~/components/ui/card'
import {ChartContainer, ChartTooltip} from '~/components/ui/chart'
import {Input} from '~/components/ui/input'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '~/components/ui/table'
import {cn} from '~/utils/misc/misc'

interface CountryData {
	code: string
	country: string
	visits: number
	fill: string
}

function FlagBar(props: any) {
	const {x, y, width, height, fill} = props
	const countryCode = props.payload?.code

	if (!countryCode) {
		return <Rectangle x={x} y={y} width={width} height={height} fill={fill} />
	}

	return (
		<g>
			<Rectangle x={x} y={y} width={width} height={height} fill={fill} />

			<foreignObject x={x} y={y} width={width} height={height}>
				<div
					style={{
						width: '100%',
						height: '100%',
						overflow: 'hidden',
						display: 'flex',
						justifyContent: 'center',
						alignItems: 'center',
						opacity: 0.6,
					}}
				>
					<ReactCountryFlag
						countryCode={countryCode}
						svg
						style={{
							width: '100%',
							height: '100%',
							objectFit: 'cover',
						}}
					/>
				</div>
			</foreignObject>
		</g>
	)
}

interface CountryVisitsProps {
	visitsByCountry: Record<string, number>
	className?: string
}

export default function VisitsByCountryCode({
	visitsByCountry,
	className,
}: CountryVisitsProps) {
	const [searchTerm, setSearchTerm] = useState('')
	const [viewMode, setViewMode] = useState<'table' | 'chart'>('table')

	const countryData = Object.entries(visitsByCountry)
		.map(([code, count]) => ({
			code,
			country: (countries as any)[code]?.name || code,
			visits: count,
			fill: `var(--color-${code.toLowerCase()})`,
		}))
		.sort((a, b) => b.visits - a.visits)

	const filteredCountries = countryData.filter(item =>
		item.country.toLowerCase().includes(searchTerm.toLowerCase()),
	)

	return (
		<Card className={cn('relative bg-background rounded-md', className)}>
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<div>
					<CardTitle>Visits by Country</CardTitle>
					<CardDescription>
						{Object.values(visitsByCountry).reduce(
							(sum, count) => sum + count,
							0,
						)}{' '}
						total
					</CardDescription>
				</div>
				<Globe className="size-6 absolute top-3 right-3 text-muted-foreground" />
			</CardHeader>
			<CardContent>
				<div className="space-y-4">
					<div className="flex items-center gap-2">
						<Input
							placeholder="Search countries..."
							value={searchTerm}
							onChange={e => setSearchTerm(e.target.value)}
							className="h-8"
						/>
						<div className="flex items-center space-x-1">
							<Button
								variant="default"
								size="sm"
								onClick={() => setViewMode('table')}
								className={
									viewMode === 'table' ? 'bg-accent text-accent-foreground' : ''
								}
							>
								Table
							</Button>
							<Button
								variant="default"
								size="sm"
								onClick={() => setViewMode('chart')}
								className={
									viewMode === 'chart' ? 'bg-accent text-accent-foreground' : ''
								}
							>
								Chart
							</Button>
						</div>
					</div>

					{viewMode === 'table' ? (
						<div className="rounded-md border flex-grow">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Country</TableHead>
										<TableHead className="text-right">Visits</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredCountries.length > 0 ? (
										filteredCountries.map(item => (
											<TableRow key={item.code}>
												<TableCell>
													<div className="flex items-center gap-2">
														<ReactCountryFlag
															countryCode={item.code}
															svg
															className="rounded-sm"
															style={{width: '1.2em', height: '1.2em'}}
														/>
														<span>{item.country}</span>
													</div>
												</TableCell>
												<TableCell className="text-right">
													{item.visits.toLocaleString()}
												</TableCell>
											</TableRow>
										))
									) : (
										<TableRow>
											<TableCell
												colSpan={2}
												className="text-center text-muted-foreground"
											>
												No countries found
											</TableCell>
										</TableRow>
									)}
								</TableBody>
							</Table>
						</div>
					) : (
						<ChartContainer
							config={Object.fromEntries(
								countryData.slice(0, 10).map(item => [
									item.code,
									{
										label: item.country,
										color: item.fill,
									},
								]),
							)}
							className="h-[250px]"
						>
							<BarChart
								accessibilityLayer
								data={filteredCountries.slice(0, 10)}
								margin={{top: 10, right: 10, left: 10, bottom: 30}}
							>
								<XAxis
									dataKey="code"
									tickLine={false}
									axisLine={false}
									tick={{fontSize: 12}}
									tickMargin={8}
								/>
								<ChartTooltip
									content={({active, payload}) => {
										if (active && payload && payload.length) {
											const data = payload[0].payload as CountryData
											return (
												<div className="rounded-lg border bg-background p-2 shadow-sm">
													<div className="flex items-center gap-2 mb-1">
														<ReactCountryFlag
															countryCode={data.code}
															svg
															className="rounded-sm"
															style={{width: '1em', height: '1em'}}
														/>
														<span className="font-medium">{data.country}</span>
													</div>
													<div>Visits: {data.visits.toLocaleString()}</div>
												</div>
											)
										}
										return null
									}}
								/>
								<Bar dataKey="visits" radius={4} shape={FlagBar} />
							</BarChart>
						</ChartContainer>
					)}
				</div>
			</CardContent>
		</Card>
	)
}
