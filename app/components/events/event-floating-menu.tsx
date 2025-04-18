import {ModernTvIcon, ZapIcon} from '@hugeicons/react'
import {EventType} from '@prisma/client'
import {Link, NavLink} from '@remix-run/react'
import {useRef} from 'react'
import {BroadcastIcon} from '~/components/icons/broadcast_icon'
import {DashboardIcon} from '~/components/icons/dashboard_icon'
import {EnvelopePlusIcon} from '~/components/icons/envelope_plus_icon'
import {LockIcon} from '~/components/icons/lock_icon'
import {MessageBubbleIcon} from '~/components/icons/message-bubble-icon'
import {PageIcon} from '~/components/icons/page_icon'
import {RocketIcon} from '~/components/icons/rocket_icon'
import {TemplateIcon} from '~/components/icons/template-icon'
import {UserCrownIcon} from '~/components/icons/user_crown_icon'
import {useIsMobile} from '~/hooks/use-mobile'
import {CommTypeSchema} from '~/routes/events+/$id+/communication+/$slug'
import {cn} from '~/utils/misc/misc'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
} from '../ui/menubar'
import {useSidebar} from '../ui/sidebar'
import {
	Tooltip,
	TooltipArrow,
	TooltipContent,
	TooltipTrigger,
} from '../ui/tooltip'

export function EventFloatingMenu({
	eventId,
	eventType,
	guestCount,
	className,
	cancelled,
}: {
	eventId: string
	guestCount: number
	className?: string
	cancelled: boolean
	eventType: EventType
}) {
	const isMobile = useIsMobile()
	const {state} = useSidebar()
	const ref = useRef<HTMLDivElement>(null)

	const ownedEvent = eventType === EventType.OWNED
	const thirdPartyEvent = eventType === EventType.THIRD_PARTY

	return (
		<>
			<div className="h-32" style={{height: ref.current?.clientHeight}} />
			<div
				ref={ref}
				className={cn(
					'fixed z-10 bottom-0 md:bottom-4 inset-x-0 flex justify-center',
					isMobile
						? null
						: state === 'collapsed'
							? 'left-[calc(var(--sidebar-width-icon)_+_theme(spacing.4))] right-[theme(spacing.4)]'
							: 'left-[calc(var(--sidebar-width)_+_theme(spacing.4))] right-[theme(spacing.4)]',
				)}
			>
				<Tooltip open={cancelled}>
					<TooltipTrigger asChild>
						<Menubar
							className={cn(
								'w-full sm:w-fit overflow-x-auto grid align-middle gap-2 shadow-xl px-1',
								className,
								ownedEvent ? 'grid-cols-5' : 'grid-cols-2',
								{'opacity-50': cancelled},
							)}
						>
							{cancelled ? <div className="absolute inset-0 z-30" /> : null}
							{ownedEvent ? (
								<MenubarMenu>
									<MenubarTrigger className="p-0 flex-1">
										<NavLink
											to={`/events/${eventId}/pages`}
											prefetch="intent"
											className={({isActive}) =>
												cn(
													'px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full',
													{
														'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full':
															isActive,
													},
												)
											}
										>
											<PageIcon className="fill-primary size-8 sm:size-10 md:size-12" />
											<span className="text-xs sm:text-sm">
												Manage <br /> Pages
											</span>
										</NavLink>
									</MenubarTrigger>
								</MenubarMenu>
							) : null}
							<MenubarMenu>
								<MenubarTrigger className="p-0 flex-1">
									<NavLink
										to={`/events/${eventId}/guests`}
										prefetch="intent"
										className={({isActive}) =>
											cn(
												'px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full',
												{
													'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full':
														isActive,
												},
											)
										}
									>
										{thirdPartyEvent ? (
											<>
												<UserCrownIcon className="fill-primary size-8 sm:size-10 md:size-12" />
												<span className="text-xs sm:text-sm">
													Guest <br /> List
												</span>
											</>
										) : (
											<>
												<EnvelopePlusIcon className="fill-primary size-8 sm:size-10 md:size-12" />
												<span className="text-xs sm:text-sm">
													Guest <br /> List
												</span>
											</>
										)}
									</NavLink>
								</MenubarTrigger>
							</MenubarMenu>
							{ownedEvent ? (
								<>
									<MenubarMenu>
										<MenubarTrigger className="px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full disabled:opacity-50 disabled:cursor-not-allowed disabled:!text-foreground">
											<MessageBubbleIcon
												className={
													'[&>path]:fill-primary size-8 sm:size-10 md:size-12'
												}
											/>
											<span className="text-xs sm:text-sm">
												Manage <br /> communication
											</span>
										</MenubarTrigger>
										<MenubarContent side="top">
											<MenubarItem className="p-0">
												<Link
													to={`/events/${eventId}/communication/email?commType=${CommTypeSchema.Values.automated}`}
													prefetch="intent"
													className="flex items-center gap-3 px-2 py-1.5 w-full"
												>
													<RocketIcon className="size-6" /> Manage automated
													templates
												</Link>
											</MenubarItem>
											<MenubarItem className="p-0">
												<Link
													to={`/events/${eventId}/communication/email?commType=${CommTypeSchema.Values.campaign}`}
													prefetch="intent"
													className="flex items-center gap-3 px-2 py-1.5 w-full"
												>
													<TemplateIcon className="size-6" /> Manage campaign
													templates
												</Link>
											</MenubarItem>
											<MenubarItem className="p-0">
												<Link
													to={`/events/${eventId}/communication/summary`}
													prefetch="intent"
													className="flex items-center gap-3 px-2 py-1.5 w-full"
												>
													<BroadcastIcon className="size-6" /> Manage
													communication
												</Link>
											</MenubarItem>
											<MenubarItem className="p-0">
												<Link
													to={`/events/${eventId}/communication/blast`}
													prefetch="intent"
													className="flex items-center gap-3 px-2 py-1.5 w-full"
												>
													<ZapIcon className="size-6" /> Blast your guests
												</Link>
											</MenubarItem>
										</MenubarContent>
									</MenubarMenu>
									<MenubarMenu>
										<MenubarTrigger className="p-0 flex-1">
											<NavLink
												to={`/events/${eventId}/workshops`}
												prefetch="intent"
												className={({isActive}) =>
													cn(
														'px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full',
														{
															'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full':
																isActive,
														},
													)
												}
											>
												<BroadcastIcon className="fill-primary size-8 sm:size-10 md:size-12" />
												<span className="text-xs sm:text-sm">
													Manage <br /> Workshops
												</span>
											</NavLink>
										</MenubarTrigger>
									</MenubarMenu>
								</>
							) : null}

							<MenubarMenu>
								<MenubarTrigger
									className="px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full disabled:opacity-50 disabled:cursor-not-allowed disabled:!text-foreground"
									disabled={guestCount === 0}
								>
									<DashboardIcon className="[&>path.graphLine]:stroke-white size-8 sm:size-10 md:size-12  [&>path#background]:fill-primary" />
									<span className="text-xs sm:text-sm">
										View <br /> Analytics
									</span>
								</MenubarTrigger>
								<MenubarContent>
									{guestCount > 0 ? (
										<NavLink
											to={`/events/${eventId}/analytics/event`}
											prefetch="intent"
											onClick={event => {
												if (guestCount === 0) {
													event.preventDefault()
												}
											}}
											className={({isActive}) =>
												cn(
													'px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full',
													{
														'cursor-not-allowed !opacity-50 !text-foreground':
															guestCount === 0,
														'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full':
															isActive,
													},
												)
											}
										>
											<DashboardIcon
												className={cn(
													'[&>path.graphLine]:stroke-white [&>path#background]:fill-secondary-200 size-8 sm:size-10 md:size-12',
													guestCount > 0
														? '[&>path.graphLine]:stroke-white [&>path#background]:fill-primary'
														: null,
												)}
											/>
											<span className="text-xs sm:text-sm">Event</span>
										</NavLink>
									) : (
										<div
											className={cn(
												'px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full',
												{
													'cursor-not-allowed !opacity-50 !text-foreground':
														guestCount === 0,
												},
											)}
										>
											<DashboardIcon
												className={cn(
													'[&>path.graphLine]:stroke-white [&>path#background]:fill-secondary-200 size-8 sm:size-10 md:size-12',
													guestCount > 0
														? '[&>path.graphLine]:stroke-white [&>path#background]:fill-primary'
														: null,
												)}
											/>
											<span className="text-xs sm:text-sm">Event</span>
										</div>
									)}
									{eventType === EventType.OWNED ? (
										<NavLink
											to={`/events/${eventId}/analytics/pages/landing`}
											prefetch="intent"
											onClick={event => {
												if (guestCount === 0) {
													event.preventDefault()
												}
											}}
											className={({isActive}) =>
												cn(
													'px-3 py-1 flex flex-col items-center justify-center gap-1 text-center cursor-pointer border rounded-sm border-transparent relative w-full',
													{
														'after:bg-primary after:absolute after:-bottom-1 after:inset-x-0 after:h-1 after:rounded-full':
															isActive,
													},
												)
											}
										>
											<ModernTvIcon className="size-8 sm:size-10 md:size-12 text-primary" />
											<span className="text-xs sm:text-sm">Pages</span>
										</NavLink>
									) : null}
								</MenubarContent>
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
			</div>
		</>
	)
}
