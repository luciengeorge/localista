import {Link} from '@remix-run/react'
import {cn} from '~/utils/misc'
import {DashboardIcon} from './icons/dashboard_icon'
import {EnvelopePlusIcon} from './icons/envelope_plus_icon'
import {MoreIcon} from './icons/more_icon'
import {PageIcon} from './icons/page_icon'
import {RocketIcon} from './icons/rocket_icon'
import {Menubar, MenubarMenu, MenubarTrigger} from './ui/menubar'

export function EventFloatingMenu({
	eventId,
	guestCount,
	className,
}: {
	eventId: string
	guestCount: number
	className?: string
}) {
	return (
		<div className="fixed bottom-6 inset-x-6 sm:inset-x-0 flex justify-center">
			<Menubar
				className={cn(
					'w-full sm:w-fit items-start justify-around sm:justify-start space-x-2 sm:space-x-3 md:space-x-6 shadow-xl px-1 sm:px-2 lg:px-6',
					className,
				)}
			>
				<MenubarMenu>
					<MenubarTrigger asChild className="px-0">
						<Link
							to={`/events/p/${eventId}`}
							prefetch="intent"
							target="_blank"
							className="flex flex-col items-center justify-center gap-1 text-center"
						>
							<PageIcon className="fill-primary size-10" />
							<span className="text-xs">
								Preview <br /> RSVP
							</span>
						</Link>
					</MenubarTrigger>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger asChild className="px-0">
						<Link
							to={`/events/${eventId}/guests`}
							prefetch="intent"
							className="flex flex-col items-center justify-center gap-1 text-center"
						>
							<EnvelopePlusIcon className="fill-primary size-10" />
							<span className="text-xs">
								Guest <br /> List
							</span>
						</Link>
					</MenubarTrigger>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger asChild className="px-0" disabled={guestCount === 0}>
						<div
							className={cn(
								'relative flex flex-col justify-center items-center gap-1 text-center',
								{
									'cursor-not-allowed !opacity-50': guestCount === 0,
								},
							)}
						>
							{guestCount > 0 ? (
								<Link
									to={`/events/${eventId}/campaign`}
									prefetch="intent"
									className="p-0 w-full absolute inset-0"
								>
									<span className="sr-only">Send invitations</span>
								</Link>
							) : null}
							<RocketIcon
								className={cn(
									'[&>path#fire]:fill-secondary-200 size-10',
									guestCount > 0 ? '[&>path#fire]:fill-primary' : null,
								)}
							/>
							<div className="flex flex-col justify-center">
								<span
									className={cn(
										'text-xs font-normal font-heading uppercase',
										guestCount > 0 ? 'group-hover:text-primary' : null,
									)}
								>
									Send <br /> invitations
								</span>
							</div>
						</div>
					</MenubarTrigger>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger asChild className="px-0" disabled={guestCount === 0}>
						<div
							className={cn(
								'relative flex flex-col justify-center items-center gap-1 text-center',
								{
									'cursor-not-allowed !opacity-50': guestCount === 0,
								},
							)}
						>
							{guestCount > 0 ? (
								<Link
									to={`/events/${eventId}/guestlist`}
									prefetch="intent"
									className="p-0 w-full absolute inset-0"
								>
									<span className="sr-only">In-Event tools</span>
								</Link>
							) : null}
							<MoreIcon
								className={cn(
									'fill-secondary-200 size-10',
									guestCount > 0 ? 'fill-primary' : null,
								)}
							/>
							<div className="flex flex-col justify-center">
								<span
									className={cn(
										'text-xs font-normal font-heading uppercase',
										guestCount > 0 ? 'group-hover:text-primary' : null,
									)}
								>
									In-event <br /> tools
								</span>
							</div>
						</div>
					</MenubarTrigger>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger asChild className="px-0" disabled={guestCount === 0}>
						<div
							className={cn(
								'relative flex flex-col justify-center items-center gap-1 text-center',
								{
									'cursor-not-allowed !opacity-50': guestCount === 0,
								},
							)}
						>
							{guestCount > 0 ? (
								<Link
									to={`/events/${eventId}/dashboard`}
									prefetch="intent"
									className="p-0 w-full absolute inset-0"
								>
									<span className="sr-only">In-Event tools</span>
								</Link>
							) : null}
							<DashboardIcon
								className={cn(
									'[&>path.graphLine]:stroke-white [&>path#background]:fill-secondary-200 size-10',
									guestCount > 0
										? '[&>path.graphLine]:stroke-white [&>path#background]:fill-primary'
										: null,
								)}
							/>
							<div className="flex flex-col justify-center">
								<span
									className={cn(
										'text-xs font-normal font-heading uppercase',
										guestCount > 0 ? 'group-hover:text-primary' : null,
									)}
								>
									Analytics <br /> Dashboard
								</span>
							</div>
						</div>
					</MenubarTrigger>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
