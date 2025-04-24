import {ArrowDown, ArrowUp, Search} from 'lucide-react'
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
import {useBreakpoint} from '~/hooks/use-breakpoint'
import {cn} from '~/utils/misc/misc'
import {CoinIcon} from '../icons/coin-icon'
import {MagnifyingGlassIcon} from '../icons/magnifying-glass-icon'
import {RocketIcon} from '../icons/rocket_icon'
import {Avatar, AvatarFallback, AvatarImage} from '../ui/avatar'
import HintTooltip from '../ui/hint-tooltip'

export type SalespersonLeaderboardData = {
	userId: string
	name: string
	imageUrl: string
	leadsCaptured: Set<string>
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

	const breakpoint = useBreakpoint()

	const leadCaptureScore = 1
	const meetingBookedScore = 2

	const sortedSalesPeople = useMemo(() => {
		const sortedDesc = salesPeople
			.map(person => ({
				...person,
				totalScore:
					person.leadsCaptured.size * leadCaptureScore +
					person.meetingsBooked * meetingBookedScore,
			}))
			.sort((a, b) => {
				let comparison = 0

				if (sortBy === 'score') {
					comparison = b.totalScore - a.totalScore
				} else if (sortBy === 'leads') {
					comparison = b.leadsCaptured.size - a.leadsCaptured.size
				} else if (sortBy === 'meetings') {
					comparison = b.meetingsBooked - a.meetingsBooked
				}

				return comparison
			})
			.map((person, index) => ({
				...person,
				rank: index + 1,
			}))
			.filter(person =>
				person.name.toLowerCase().includes(searchQuery.toLowerCase()),
			)

		if (sortOrder === 'asc') {
			return sortedDesc.reverse()
		}

		return sortedDesc
	}, [salesPeople, searchQuery, sortBy, sortOrder])

	function getRankIcon(rank: number, totalRanks: number) {
		const remainingHalfwayMark = 3 + (totalRanks - 3) / 2
		if (rank <= 3) {
			return <RocketIcon className="size-6 sm:size-8" />
		} else if (rank < remainingHalfwayMark) {
			return <CoinIcon className="size-6 sm:size-8" />
		}

		return <MagnifyingGlassIcon className="size-6 sm:size-8" />
	}

	return (
		<Card className={cn('bg-white max-w-screen-lg', className)}>
			<CardHeader>
				<CardTitle className="text-2xl font-bold">Sales Leaderboard</CardTitle>
				<div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mt-4">
					<div className="relative flex-1">
						<Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
						<Input
							placeholder="Search for someone"
							className="pl-8"
							value={searchQuery}
							onChange={e => setSearchQuery(e.target.value)}
						/>
					</div>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								type="button"
								variant="default"
								size={breakpoint.sm ? 'default' : 'sm'}
								className="w-full sm:w-auto"
							>
								Sort by: {sortBy.charAt(0).toUpperCase() + sortBy.slice(1)}
								{sortOrder === 'asc' ? (
									<ArrowUp className="ml-2 size-4" />
								) : (
									<ArrowDown className="ml-2 size-4" />
								)}
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuItem
								onClick={() => {
									setSortBy('score')
									setSortOrder('desc')
								}}
							>
								Total Score (Descending)
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() => {
									setSortBy('score')
									setSortOrder('asc')
								}}
							>
								Total Score (Ascending)
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() => {
									setSortBy('leads')
									setSortOrder('desc')
								}}
							>
								Leads (Descending)
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() => {
									setSortBy('meetings')
									setSortOrder('desc')
								}}
							>
								Meetings (Descending)
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</CardHeader>
			<CardContent>
				<div className="space-y-1">
					<div className="flex items-center justify-end px-2 sm:px-3 text-muted-foreground font-semibold">
						<span>score</span>
						<HintTooltip text="Lead Captured = 1 point. Meeting booked = 2 points." />
					</div>
					{sortedSalesPeople.length === 0 ? (
						<p className="text-lg text-muted-foreground mx-auto p-6 rounded-lg border bg-accent">
							No {searchQuery ? 'one' : 'data'} found
						</p>
					) : (
						<div className="divide-y divide-gray-200">
							{sortedSalesPeople.map(person => (
								<div
									key={person.userId}
									className={cn(
										'relative flex items-center justify-between p-2 sm:p-3 my-2',
									)}
								>
									<div className="flex items-end justify-between gap-x-2 sm:gap-x-8 flex-1">
										<div className="flex items-center gap-x-2 font-heading text-center">
											<span className="relative z-10 text-2xl font-bold w-6">
												{person.rank}
											</span>
											{getRankIcon(person.rank, sortedSalesPeople.length)}
											<div className="flex items-center gap-x-2">
												<Avatar className="size-8 sm:size-12 rounded-full object-cover border">
													<AvatarImage
														src={person.imageUrl}
														alt={person.name}
														loading="lazy"
													/>
													<AvatarFallback
														className={cn(
															'bg-accent shrink-0 rounded-none size-full font-heading',
														)}
													>
														{person.name.split(' ')[0]?.[0]?.toUpperCase()}
														{person.name.split(' ')[1]?.[0]?.toUpperCase()}
													</AvatarFallback>
												</Avatar>
												<div className="flex flex-col items-start">
													<p className="font-semibold">{person.name}</p>

													<p className="flex items-center gap-x-1 text-xs text-muted-foreground">
														<span className="text-inherit">
															Leads
															<span className="ml-1 font-medium text-foreground">
																{person.leadsCaptured.size}
															</span>
														</span>

														<span>|</span>

														<span className="text-inherit">
															Meetings
															<span className="ml-1 font-medium text-foreground">
																{person.meetingsBooked}
															</span>
														</span>
													</p>
												</div>
											</div>
										</div>

										<div>
											<p className="text-muted-foreground text-right grow shrink-0">
												{person.totalScore}
											</p>
										</div>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			</CardContent>
		</Card>
	)
}
