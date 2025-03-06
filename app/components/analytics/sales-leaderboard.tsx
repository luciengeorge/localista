import {UserIcon} from '@hugeicons/react'
import {ArrowUpDown, Rocket, Search} from 'lucide-react'
import {useMemo, useState} from 'react'
import {Button} from '~/components/ui/button'
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {Input} from '~/components/ui/input'
import {cn} from '~/utils/misc'

export type SalespersonLeaderboardData = {
	userId: string
	name: string
	imageUrl: string
	leadsCaptured: number
	meetingsBooked: number
}

interface SalesLeaderboardProps {
	className?: string
	salesPeople: SalespersonLeaderboardData[]
}

export default function SalesLeaderboard({
	salesPeople,
	className,
}: SalesLeaderboardProps) {
	const [searchQuery, setSearchQuery] = useState('')
	const [sortBy, setSortBy] = useState<'score' | 'leads' | 'meetings'>('score')
	const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

	const sortedSalesPeople = useMemo(() => {
		return salesPeople
			.map(person => ({
				...person,
				totalScore: person.leadsCaptured + person.meetingsBooked,
			}))
			.filter(person =>
				person.name.toLowerCase().includes(searchQuery.toLowerCase()),
			)
			.sort((a, b) => {
				let comparison = 0

				if (sortBy === 'score') {
					comparison = a.totalScore - b.totalScore
				} else if (sortBy === 'leads') {
					comparison = a.leadsCaptured - b.leadsCaptured
				} else if (sortBy === 'meetings') {
					comparison = a.meetingsBooked - b.meetingsBooked
				} else if (sortBy === 'name') {
					comparison = a.name.localeCompare(b.name)
				}

				return sortOrder === 'desc' ? -comparison : comparison
			})
	}, [salesPeople, searchQuery, sortBy, sortOrder])

	function getRankIcon(index: number) {
		if (index < 2) return <Rocket className="h-5 w-5 text-orange-500" />
		return <UserIcon className="size-5 text-orange-500" />
	}

	return (
		<Card className={cn('bg-white', className)}>
			<CardHeader>
				<CardTitle className="text-2xl font-bold">Sales Leaderboard</CardTitle>
				<div className="flex flex-col sm:flex-row gap-4 mt-4">
					<div className="relative flex-1">
						<Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
						<Input
							placeholder="Search salespeople..."
							className="pl-8"
							value={searchQuery}
							onChange={e => setSearchQuery(e.target.value)}
						/>
					</div>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="default" className="w-full sm:w-auto">
								Sort by: {sortBy.charAt(0).toUpperCase() + sortBy.slice(1)}
								<ArrowUpDown className="ml-2 h-4 w-4" />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuItem
								onClick={() => {
									setSortBy('score')
									setSortOrder('desc')
								}}
							>
								Total Score (Highest first)
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() => {
									setSortBy('score')
									setSortOrder('asc')
								}}
							>
								Total Score (Lowest first)
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() => {
									setSortBy('leads')
									setSortOrder('desc')
								}}
							>
								Leads (Highest first)
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() => {
									setSortBy('meetings')
									setSortOrder('desc')
								}}
							>
								Meetings (Highest first)
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</CardHeader>
			<CardContent>
				<div className="space-y-2">
					{sortedSalesPeople.length === 0 ? (
						<p className="text-lg text-muted-foreground mx-auto p-6 rounded-lg border bg-accent">
							No {searchQuery ? 'salespeople' : 'data'} found
						</p>
					) : (
						<>
							{sortedSalesPeople.map((person, index) => (
								<div
									key={person.userId}
									className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50"
								>
									<div className="flex items-center gap-x-6 flex-1">
										<div className="flex items-center gap-x-1">
											<span className="text-xl font-bold w-6">{index + 1}</span>
											{getRankIcon(index)}
										</div>
										<div className="h-10 w-10 rounded-full overflow-hidden">
											<img
												src={person.imageUrl || '/placeholder.svg'}
												alt={person.name}
												width={40}
												height={40}
												className="object-cover"
											/>
										</div>
										<div className="ml-2">
											<div className="font-semibold">{person.name}</div>
											<div className="flex items-center gap-x-2 text-xs text-muted-foreground">
												<span>Leads captured: {person.leadsCaptured}</span>
												<span>-</span>
												<span>Meetings booked: {person.meetingsBooked}</span>
											</div>
										</div>
									</div>
									<div className="text-xl">
										Score:{' '}
										<span className="text-inherit font-medium">
											{person.totalScore}
										</span>
									</div>
								</div>
							))}
						</>
					)}
				</div>
			</CardContent>
		</Card>
	)
}
