import {Link, useLoaderData} from '@remix-run/react'
import {type loader as eventLoader} from '~/routes/events+/$id+/index'
import {cn} from '~/utils/misc'
import {BroadcastIcon} from './icons/broadcast_icon'
import {DashboardIcon} from './icons/dashboard_icon'
import {EnvelopePlusIcon} from './icons/envelope_plus_icon'
import {LockIcon} from './icons/lock_icon'
import {PageIcon} from './icons/page_icon'
import {RocketIcon} from './icons/rocket_icon'
import {Card} from './ui/card'
import {Separator} from './ui/separator'
import {
	Tooltip,
	TooltipArrow,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

export function EventActions() {
	const {event} = useLoaderData<typeof eventLoader>()
	const eventId = event.id
	const guestCount = event._count.guests

	return (
		<>
			<TooltipProvider>
				<Tooltip open={guestCount === 0 || Boolean(event.cancelledAt)}>
					<TooltipTrigger asChild>
						<div className="relative z-10">
							<Card
								className="hidden lg:block
            after:absolute after:-z-[2] after:top-2 after:left-2 after:right-[-8px]
            after:bottom-[-8px] after:bg-accent after:border after:rounded-xl"
							>
								<div
									className={cn(
										'px-6 py-8 flex items-center gap-3 w-full h-full relative group rounded-t-xl',
										event.cancelledAt
											? 'cursor-not-allowed opacity-50'
											: 'hover:bg-secondary-100',
									)}
								>
									{event.cancelledAt ? null : (
										<Link
											to={`/events/p/${eventId}`}
											className="p-0 w-full absolute inset-0"
											prefetch="intent"
											target="_blank"
										>
											<span className="sr-only">Edit RSVP page</span>
										</Link>
									)}
									<PageIcon
										className={cn(
											'size-12',
											event.cancelledAt ? 'fill-secondary-200' : 'fill-primary',
										)}
									/>
									<div className="flex flex-col justify-center">
										<h6
											className={cn(
												'mb-0 !leading-4 !text-base font-semibold',
												{'group-hover:text-primary': !event.cancelledAt},
											)}
										>
											Edit RSVP page
										</h6>
										<span className="text-secondary-700">
											See how your event page looks to your guests
										</span>
									</div>
								</div>

								<Separator />

								<div
									className={cn(
										'px-6 py-8 flex items-center gap-3 w-full h-full relative group',
										event.cancelledAt
											? 'cursor-not-allowed opacity-50'
											: 'hover:bg-secondary-100',
									)}
								>
									{event.cancelledAt ? null : (
										<Link
											to={`/events/${eventId}/guests`}
											className="p-0 w-full absolute inset-0"
											prefetch="intent"
										>
											<span className="sr-only">Manage guest list</span>
										</Link>
									)}
									<EnvelopePlusIcon
										className={cn(
											'size-12',
											!event.cancelledAt
												? 'fill-primary'
												: 'fill-secondary-200',
										)}
									/>
									<div className="flex flex-col justify-center">
										<h6
											className={cn(
												'mb-0 !leading-4 !text-base font-semibold',
												{'group-hover:text-primary': !event.cancelledAt},
											)}
										>
											Manage guest list
										</h6>
										<span className="text-secondary-700">
											Optimize your guest list
										</span>
									</div>
								</div>

								<Separator />

								<div className="relative">
									<div
										className={cn(
											'px-6 py-8 flex items-center gap-3 w-full h-full relative group',
											event.cancelledAt
												? 'cursor-not-allowed opacity-50'
												: 'hover:bg-secondary-100',
										)}
									>
										{event.cancelledAt ? null : (
											<Link
												to={`/events/${eventId}/workshops`}
												className="p-0 w-full absolute inset-0"
												prefetch="intent"
											>
												<span className="sr-only">Manage Workshops</span>
											</Link>
										)}
										<div className="flex items-center gap-3">
											<BroadcastIcon
												className={cn(
													'size-12',
													event.cancelledAt
														? '[&>path]:fill-secondary-200'
														: '[&>path]:fill-primary',
												)}
											/>
											<div className="flex flex-col justify-center">
												<h6
													className={cn(
														'mb-0 !leading-4 !text-base font-semibold',
														{'group-hover:text-primary': !event.cancelledAt},
													)}
												>
													Manage Workshops
												</h6>
												<span className="text-secondary-700">
													Create and manage workshops for your event
												</span>
											</div>
										</div>
									</div>
								</div>

								<Separator />

								<div className="relative">
									<div
										className={cn(
											'px-6 py-8 flex items-center justify-between gap-3 w-full h-full relative group',
											guestCount > 0 && !event.cancelledAt
												? 'hover:bg-secondary-100'
												: 'cursor-not-allowed opacity-50',
										)}
									>
										{guestCount > 0 && !event.cancelledAt ? (
											<Link
												to={`/events/${eventId}/campaign`}
												className="p-0 w-full absolute inset-0"
												prefetch="intent"
											>
												<span className="sr-only">Send invitations</span>
											</Link>
										) : null}
										<div className="flex items-center gap-3">
											<RocketIcon
												className={cn(
													'[&>path#fire]:fill-secondary-200 size-12',
													{
														'[&>path#fire]:fill-primary':
															guestCount > 0 && !event.cancelledAt,
													},
												)}
											/>
											<div className="flex flex-col justify-center">
												<h6
													className={cn(
														'mb-0 !leading-4 !text-base font-semibold',
														{
															'group-hover:text-primary':
																guestCount > 0 && !event.cancelledAt,
														},
													)}
												>
													Send invitations
												</h6>
												<span className="text-secondary-700">
													Create a campaign to promote your event
												</span>
											</div>
										</div>
										{guestCount === 0 ? <LockIcon className="size-8" /> : null}
									</div>
								</div>

								<Separator />

								<div className="relative">
									<div
										className={cn(
											'px-6 py-8 flex items-center justify-between gap-3 w-full h-full relative group rounded-b-xl',
											guestCount > 0 && !event.cancelledAt
												? 'hover:bg-secondary-100'
												: 'cursor-not-allowed opacity-50',
										)}
									>
										{guestCount > 0 && !event.cancelledAt ? (
											<Link
												to={`/events/${eventId}/dashboard`}
												className="p-0 w-full absolute inset-0"
												prefetch="intent"
											>
												<span className="sr-only">Analytics Dashboard</span>
											</Link>
										) : null}
										<div className="flex items-center gap-3">
											<DashboardIcon
												className={cn(
													'[&>path.graphLine]:stroke-white [&>path#background]:fill-secondary-200 size-12',
													{
														'[&>path.graphLine]:stroke-white [&>path#background]:fill-primary':
															guestCount > 0 && !event.cancelledAt,
													},
												)}
											/>
											<div className="flex flex-col justify-center">
												<h6
													className={cn(
														'mb-0 !leading-4 !text-base font-semibold',
														{
															'group-hover:text-primary':
																guestCount > 0 && !event.cancelledAt,
														},
													)}
												>
													Analytics Dashboard
												</h6>
												<span className="text-secondary-700">
													View analytics for your event
												</span>
											</div>
										</div>
										{guestCount === 0 ? <LockIcon className="size-8" /> : null}
									</div>
								</div>
							</Card>
						</div>
					</TooltipTrigger>

					<TooltipContent
						side="bottom"
						className="border-black hidden lg:flex items-center gap-2"
					>
						<TooltipArrow className="fill-black" width={20} height={10} />
						<LockIcon />{' '}
						{event.cancelledAt
							? 'Event cancelled'
							: 'Add guests to your event to access the analytics dashboard'}
					</TooltipContent>
				</Tooltip>
			</TooltipProvider>
		</>
	)
}
