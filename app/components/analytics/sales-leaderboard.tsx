import {InformationCircleIcon} from '@hugeicons/react'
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
import {cn} from '~/utils/misc'
import {CoinIcon} from '../icons/coin-icon'
import {MagnifyingGlassIcon} from '../icons/magnifying-glass-icon'
import {RocketIcon} from '../icons/rocket_icon'
import {Avatar, AvatarFallback, AvatarImage} from '../ui/avatar'
import {ScrollArea} from '../ui/scroll-area'
import {Tooltip, TooltipContent, TooltipTrigger} from '../ui/tooltip'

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

	const breakpoint = useBreakpoint()

	const leadCaptureScore = 1
	const meetingBookedScore = 2

	const sortedSalesPeople = useMemo(() => {
		const sortedDesc = salesPeople
			.map(person => ({
				...person,
				totalScore:
					person.leadsCaptured * leadCaptureScore +
					person.meetingsBooked * meetingBookedScore,
			}))
			.sort((a, b) => {
				let comparison = 0

				if (sortBy === 'score') {
					comparison = b.totalScore - a.totalScore
				} else if (sortBy === 'leads') {
					comparison = b.leadsCaptured - a.leadsCaptured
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
			return <RocketIcon className="size-8" />
		} else if (rank < remainingHalfwayMark) {
			return <CoinIcon className="size-8" />
		}

		return <MagnifyingGlassIcon className="size-8" />
	}

	return (
		<Card className={cn('bg-white max-w-screen-lg', className)}>
			<CardHeader>
				<CardTitle className="text-2xl font-bold">Sales Leaderboard</CardTitle>
				<div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mt-4">
					<div className="relative flex-1">
						<Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
						<Input
							placeholder="Search salespeople"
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
					{sortedSalesPeople.length === 0 ? (
						<p className="text-lg text-muted-foreground mx-auto p-6 rounded-lg border bg-accent">
							No {searchQuery ? 'salespeople' : 'data'} found
						</p>
					) : (
						<ScrollArea viewPortClassName="max-h-[300px] sm:max-h-[450px]">
							<div className="divide-y divide-gray-200">
								{sortedSalesPeople.map((person, index) => (
									<div
										key={person.userId}
										className={cn(
											'relative flex items-center justify-between p-2 sm:p-3 my-2 max-sm:pb-8',
										)}
									>
										<div className="flex items-center gap-x-2 sm:gap-x-8 flex-1">
											<div>
												<div className="flex items-center gap-x-2 font-heading text-center w-[60px]">
													<span className="relative z-10 text-2xl font-bold w-6">
														{person.rank}
													</span>
													{getRankIcon(person.rank, sortedSalesPeople.length)}
												</div>
												{/* <p className="sm:hidden text-muted-foreground text-xs self-end">
													Score:{' '}
													<span className="font-medium !text-base text-foreground">
														{person.totalScore}
													</span>
												</p> */}
											</div>
											<div className="flex items-center gap-x-2">
												<Avatar className="size-12 rounded-full object-cover border">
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
														{person.name.split(' ')[0][0]?.toUpperCase()}
														{person.name.split(' ')[1][0]?.toUpperCase()}
													</AvatarFallback>
												</Avatar>
												<div>
													<p className="font-semibold">{person.name}</p>

													<p className="flex items-center gap-x-1 text-xs text-muted-foreground">
														<span className="text-inherit">
															Leads
															<span className="ml-1 font-medium text-foreground">
																{person.leadsCaptured}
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
										<p className="absolute right-1 bottom-1 text-muted-foreground self-end">
											<span className="inline-flex items-center gap-x-1 text-xs sm:text-sm">
												<Tooltip>
													<TooltipTrigger asChild>
														<InformationCircleIcon className="size-3" />
													</TooltipTrigger>
													<TooltipContent className="max-w-64">
														<p>
															Lead Captured = <strong>1</strong> point. Meeting
															booked = <strong>2</strong> points.
														</p>
													</TooltipContent>
												</Tooltip>
												Score:
											</span>{' '}
											<span className="font-medium text-base sm:text-lg text-foreground">
												{person.totalScore}
											</span>
										</p>
									</div>
								))}
							</div>
						</ScrollArea>
					)}
				</div>
			</CardContent>
		</Card>
	)
}
