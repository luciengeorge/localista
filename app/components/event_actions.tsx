import {Link} from '@remix-run/react'
import {useIsMobile} from '~/hooks/use-mobile'
import {cn} from '~/utils/misc'
import {DashboardIcon} from './icons/dashboard_icon'
import {EnvelopePlusIcon} from './icons/envelope_plus_icon'
import {LockIcon} from './icons/lock_icon'
import {MoreIcon} from './icons/more_icon'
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

export function EventActions({
	eventId,
	guestCount,
}: {
	eventId: string
	guestCount: number
}) {
	const isMobile = useIsMobile()
	return (
		<>
			<TooltipProvider>
				<Tooltip open={guestCount === 0}>
					<TooltipTrigger asChild>
						<div className="relative z-10">
							<Card
								className="hidden lg:block
            after:absolute after:-z-[2] after:top-2 after:left-2 after:right-[-8px]
            after:bottom-[-8px] after:bg-accent after:border after:rounded-xl"
							>
								<div className="px-6 py-8 flex items-center gap-3 w-full h-full relative group rounded-t-xl hover:bg-secondary-100">
									<Link
										to={`/events/p/${eventId}`}
										className="p-0 w-full absolute inset-0"
										prefetch="intent"
										target="_blank"
									>
										<span className="sr-only">Preview RSVP page</span>
									</Link>
									<PageIcon className="fill-primary size-12" />
									<div className="flex flex-col justify-center">
										<h6 className="group-hover:text-primary mb-0 !leading-4 !text-base font-semibold">
											Preview RSVP page
										</h6>
										<span className="text-secondary-700">
											See how your event page looks to your guests
										</span>
									</div>
								</div>

								<Separator />

								<div className="px-6 py-8 flex items-center gap-3 w-full h-full relative group hover:bg-secondary-100">
									<Link
										to={`/events/${eventId}/guests`}
										className="p-0 w-full absolute inset-0"
										prefetch="intent"
									>
										<span className="sr-only">Manage guest list</span>
									</Link>
									<EnvelopePlusIcon className="fill-primary size-12" />
									<div className="flex flex-col justify-center">
										<h6 className="group-hover:text-primary mb-0 !leading-4 !text-base font-semibold">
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
											'px-6 py-8 flex items-center justify-between gap-3 w-full h-full relative group',
											guestCount > 0
												? 'hover:bg-secondary-100'
												: 'cursor-not-allowed opacity-50',
										)}
									>
										{guestCount > 0 ? (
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
													guestCount > 0 ? '[&>path#fire]:fill-primary' : null,
												)}
											/>
											<div className="flex flex-col justify-center">
												<h6
													className={cn(
														'mb-0 !leading-4 !text-base font-semibold',
														guestCount > 0 ? 'group-hover:text-primary' : null,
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
											'px-6 py-8 flex items-center justify-between gap-3 w-full h-full relative group',
											guestCount > 0
												? 'hover:bg-secondary-100'
												: 'cursor-not-allowed opacity-50',
										)}
									>
										{guestCount > 0 ? (
											<Link
												to={`/events/${eventId}/guestlist`}
												className="p-0 w-full absolute inset-0"
												prefetch="intent"
											>
												<span className="sr-only">In-event & check-ins</span>
											</Link>
										) : null}
										<div className="flex items-center gap-3">
											<MoreIcon
												className={cn(
													'fill-secondary-200 size-12',
													guestCount > 0 ? 'fill-primary' : null,
												)}
											/>
											<div className="flex flex-col justify-center">
												<h6
													className={cn(
														'mb-0 !leading-4 !text-base font-semibold',
														guestCount > 0 ? 'group-hover:text-primary' : null,
													)}
												>
													In-event & check-ins
												</h6>
												<span className="text-secondary-700">
													Capture your guests' interactions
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
											guestCount > 0
												? 'hover:bg-secondary-100'
												: 'cursor-not-allowed opacity-50',
										)}
									>
										{guestCount > 0 ? (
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
													guestCount > 0
														? '[&>path.graphLine]:stroke-white [&>path#background]:fill-primary'
														: null,
												)}
											/>
											<div className="flex flex-col justify-center">
												<h6
													className={cn(
														'mb-0 !leading-4 !text-base font-semibold',
														guestCount > 0 ? 'group-hover:text-primary' : null,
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
						side={isMobile ? 'top' : 'bottom'}
						className="border-black hidden lg:flex items-center gap-2"
					>
						<TooltipArrow className="fill-black" width={20} height={10} />
						<LockIcon /> Add guests to your event to access the analytics
						dashboard
					</TooltipContent>
				</Tooltip>
			</TooltipProvider>
		</>
	)
}
