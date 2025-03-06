import {InformationCircleIcon} from '@hugeicons/react'
import {ArrowDown, ArrowUp, Rocket, Search} from 'lucide-react'
import {useMemo, useState} from 'react'
import {Button} from '~/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '~/components/ui/card'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {Input} from '~/components/ui/input'
import {cn, getOrdinalSuffix} from '~/utils/misc'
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
				rankString: getOrdinalSuffix(index + 1),
			}))
			.filter(person =>
				person.name.toLowerCase().includes(searchQuery.toLowerCase()),
			)

		if (sortOrder === 'asc') {
			return sortedDesc.reverse()
		}

		return sortedDesc
	}, [salesPeople, searchQuery, sortBy, sortOrder])

	function getRankIcon(rank: number) {
		if (rank <= 3)
			return (
				<Rocket
					className={cn(
						'size-full',
						rank === 1
							? 'text-gold/50'
							: rank === 2
								? 'text-silver/50'
								: 'text-bronze/50',
					)}
				/>
			)
		return null
	}

	return (
		<Card className={cn('bg-white', className)}>
			<CardHeader>
				<CardTitle className="text-2xl font-bold">Sales Leaderboard</CardTitle>
				<CardDescription>See sales performance by person</CardDescription>
				<div className="flex flex-col sm:flex-row gap-4 mt-4">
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
							<Button variant="default" className="w-full sm:w-auto">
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
				<div className="space-y-2">
					{sortedSalesPeople.length === 0 ? (
						<p className="text-lg text-muted-foreground mx-auto p-6 rounded-lg border bg-accent">
							No {searchQuery ? 'salespeople' : 'data'} found
						</p>
					) : (
						<ScrollArea viewPortClassName="max-h-[400px]">
							{sortedSalesPeople.map((person, index) => (
								<div
									key={person.userId}
									className={cn(
										'flex items-center justify-between p-2 sm:p-3 mb-4 sm:mb-0 sm:rounded-lg hover:bg-accent',
										{
											'max-sm:border-b max-sm:pb-2':
												index !== sortedSalesPeople.length - 1,
										},
									)}
								>
									<div className="flex items-center gap-x-2 sm:gap-x-8 flex-1">
										<div>
											<div className="relative font-heading text-muted-foreground text-center w-[40px] sm:w-[60px]">
												<span className="relative z-10 text-xl font-bold w-6">
													{person.rankString}
												</span>
												<div className="absolute-center scale-125">
													{getRankIcon(person.rank)}
												</div>
											</div>
											<p className="sm:hidden text-muted-foreground text-xs self-end">
												Score:{' '}
												<span className="font-medium !text-base text-foreground">
													{person.totalScore}
												</span>
											</p>
										</div>
										<div className="flex items-center gap-x-2">
											<Avatar className="size-14 sm:size-10 rounded-full object-cover">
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

												<div className="flex flex-col sm:flex-row sm:items-center gap-y-1 gap-x-2 text-xs text-muted-foreground">
													<p className="text-xs sm:text-sm">
														Leads captured:{' '}
														<span className="font-medium text-foreground">
															{person.leadsCaptured}
														</span>
													</p>

													<span className="hidden sm:block text-foreground">
														-
													</span>

													<p className="text-xs sm:text-sm">
														Meetings booked:{' '}
														<span className="font-medium text-foreground">
															{person.meetingsBooked}
														</span>
													</p>
												</div>
											</div>
										</div>
									</div>
									<p className="hidden sm:flex items-center text-muted-foreground text-sm self-end">
										<span className="flex items-center gap-x-1">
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
										<span className="block font-medium !text-xl text-foreground text-end min-w-[30px]">
											{person.totalScore}
										</span>
									</p>
								</div>
							))}
						</ScrollArea>
					)}
				</div>
			</CardContent>
		</Card>
	)
}
