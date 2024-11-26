import {Link, NavLink, useLocation} from '@remix-run/react'
import {useRef} from 'react'
import {useIsMobile} from '~/hooks/use-mobile'
import {cn} from '~/utils/misc'
import {BroadcastIcon} from './icons/broadcast_icon'
import {DashboardIcon} from './icons/dashboard_icon'
import {EnvelopePlusIcon} from './icons/envelope_plus_icon'
import {LockIcon} from './icons/lock_icon'
import {PageIcon} from './icons/page_icon'
import {RocketIcon} from './icons/rocket_icon'
import {Menubar, MenubarMenu, MenubarTrigger} from './ui/menubar'
import {useSidebar} from './ui/sidebar'
import {
	Tooltip,
	TooltipArrow,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

export function EventFloatingMenu({
	eventId,
	guestCount,
	className,
	cancelled,
}: {
	eventId: string
	guestCount: number
	className?: string
	cancelled: boolean
}) {
	const isMobile = useIsMobile()
	const ref = useRef<HTMLDivElement>(null)
	const {state} = useSidebar()
	const {pathname} = useLocation()

	return (
		<>
			<div className="h-32" style={{height: ref.current?.clientHeight}} />
			<div
				ref={ref}
				className={cn(
					'fixed z-10 bottom-0 sm:bottom-4 inset-x-0 flex justify-center',
					isMobile
						? null
						: state === 'collapsed'
							? 'left-[calc(var(--sidebar-width-icon)_+_theme(spacing.4))] right-[theme(spacing.4)]'
							: 'left-[calc(var(--sidebar-width)_+_theme(spacing.4))] right-[theme(spacing.4)]',
				)}
			>
				<TooltipProvider>
					<Tooltip open={cancelled}>
						<TooltipTrigger asChild>
							<Menubar
								className={cn(
									'w-full sm:w-fit overflow-x-auto grid grid-cols-5 align-middle gap-2 sm:gap-8 shadow-xl px-1 sm:px-6 relative',
									className,
									{'opacity-50': cancelled},
								)}
							>
								{cancelled ? <div className="absolute inset-0 z-30" /> : null}
								<MenubarMenu>
									<MenubarTrigger asChild>
										<Link
											to={`/events/p/${eventId}`}
											prefetch="intent"
											target="_blank"
											className="flex flex-col items-center justify-center gap-1 text-center cursor-pointer flex-1"
										>
											<PageIcon className="fill-primary size-10 sm:size-12" />
											<span className="text-xs sm:text-sm">
												Edit <br /> RSVP
											</span>
										</Link>
									</MenubarTrigger>
								</MenubarMenu>
								<MenubarMenu>
									<MenubarTrigger className="p-0 flex-1">
										<NavLink
											to={`/events/${eventId}/guests`}
											prefetch="intent"
											className={({isActive}) =>
												cn(
													'px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full',
													isActive
														? 'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full'
														: null,
												)
											}
										>
											<EnvelopePlusIcon className="fill-primary size-10 sm:size-12" />
											<span className="text-xs sm:text-sm">
												Guest <br /> List
											</span>
										</NavLink>
									</MenubarTrigger>
								</MenubarMenu>
								<MenubarMenu>
									<MenubarTrigger asChild>
										<div
											className={cn(
												'relative flex flex-col justify-center items-center gap-1 text-center group border rounded-sm border-transparent flex-1',
												{
													'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full':
														pathname.includes('/workshops'),
												},
											)}
										>
											<Link
												to={`/events/${eventId}/workshops`}
												prefetch="intent"
												className="p-0 w-full absolute inset-0"
											>
												<span className="sr-only">Manage Workshops</span>
											</Link>
											<BroadcastIcon className="size-10 sm:size-12 [&>path]:fill-primary" />
											<div className="flex flex-col justify-center">
												<span className="text-xs sm:text-sm font-normal font-heading uppercase group-hover:text-primary">
													Manage <br /> Workshops
												</span>
											</div>
										</div>
									</MenubarTrigger>
								</MenubarMenu>
								<MenubarMenu>
									<MenubarTrigger asChild disabled={guestCount === 0}>
										<div
											className={cn(
												'relative flex flex-col justify-center items-center gap-1 text-center group border rounded-sm border-transparent flex-1',
												{
													'cursor-not-allowed !opacity-50': guestCount === 0,
													'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full':
														pathname.includes('/campaign'),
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
													'[&>path#fire]:fill-secondary-200 size-10 sm:size-12',
													guestCount > 0 ? '[&>path#fire]:fill-primary' : null,
												)}
											/>
											<div className="flex flex-col justify-center">
												<span
													className={cn(
														'text-xs sm:text-sm font-normal font-heading uppercase',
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
									<MenubarTrigger asChild disabled={guestCount === 0}>
										<div
											className={cn(
												'relative flex flex-col justify-center items-center gap-1 text-center group border rounded-sm border-transparent flex-1',
												{
													'cursor-not-allowed !opacity-50': guestCount === 0,
													'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full':
														pathname.includes('/dashboard'),
												},
											)}
										>
											{guestCount > 0 ? (
												<Link
													to={`/events/${eventId}/dashboard`}
													prefetch="intent"
													className="p-0 w-full absolute inset-0"
												>
													<span className="sr-only">Analytics Dashboard</span>
												</Link>
											) : null}
											<DashboardIcon
												className={cn(
													'[&>path.graphLine]:stroke-white [&>path#background]:fill-secondary-200 size-10 sm:size-12',
													guestCount > 0
														? '[&>path.graphLine]:stroke-white [&>path#background]:fill-primary'
														: null,
												)}
											/>
											<div className="flex flex-col justify-center">
												<span
													className={cn(
														'text-xs sm:text-sm font-normal font-heading uppercase',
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
						</TooltipTrigger>
						<TooltipContent
							side="top"
							className="border-black lg:hidden flex items-center gap-2"
						>
							<TooltipArrow className="fill-black" width={20} height={10} />
							<LockIcon /> Event cancelled
						</TooltipContent>
					</Tooltip>
				</TooltipProvider>
			</div>
		</>
	)
}
