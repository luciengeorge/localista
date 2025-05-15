import {useHydrated} from '@/hooks/use-hydrated'
import {CommTypeSchema} from '@/routes/events+/$id+/communication+/$slug'
import {type loader as eventLoader} from '@/routes/events+/$id+/index'
import {cn} from '@/utils/misc/misc'
import {ModernTvIcon, ZapIcon} from '@hugeicons/react'
import {Link, useLoaderData} from 'react-router'
import {EventType} from '~/prisma/client'
import {BroadcastIcon} from '../icons/broadcast_icon'
import {DashboardIcon} from '../icons/dashboard_icon'
import {EnvelopePlusIcon} from '../icons/envelope_plus_icon'
import {LockIcon} from '../icons/lock_icon'
import {MessageBubbleIcon} from '../icons/message-bubble-icon'
import {PageIcon} from '../icons/page_icon'
import {RocketIcon} from '../icons/rocket_icon'
import {TemplateIcon} from '../icons/template-icon'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '../ui/accordion'
import {buttonVariants} from '../ui/button'
import {Card} from '../ui/card'
import {Separator} from '../ui/separator'
import {
	Tooltip,
	TooltipArrow,
	TooltipContent,
	TooltipTrigger,
} from '../ui/tooltip'

export function EventMenu() {
	const {event} = useLoaderData<typeof eventLoader>()
	const eventId = event.id
	const guestCount = event._count.guests
	const isHydrated = useHydrated()

	const ownedEvent = event.type === EventType.OWNED

	return (
		<>
			<Tooltip open={guestCount === 0 || Boolean(event.cancelledAt)}>
				<TooltipTrigger asChild>
					<div className="relative z-10">
						<Card
							className="hidden lg:block
        after:absolute after:-z-[2] after:top-2 after:left-2 after:right-[-8px]
        after:bottom-[-8px] after:bg-accent after:border after:rounded-xl"
						>
							{ownedEvent ? (
								<>
									<div
										className={cn(
											'px-6 py-8 flex items-center gap-3 w-full h-full relative group rounded-t-xl',
											event.cancelledAt
												? 'cursor-not-allowed opacity-50'
												: 'hover:bg-secondary-100',
										)}
									>
										<Link
											to={`/events/${eventId}/pages`}
											className="p-0 w-full absolute inset-0"
											prefetch="intent"
										>
											<span className="sr-only">Manage pages</span>
										</Link>
										<PageIcon
											className={cn(
												'size-12',
												event.cancelledAt
													? 'fill-secondary-200'
													: 'fill-primary',
											)}
										/>
										<div className="flex flex-col justify-center">
											<h6
												className={cn(
													'mb-0 !leading-4 !text-base font-semibold',
													{
														'group-hover:text-primary': !event.cancelledAt,
													},
												)}
											>
												Manage Pages
											</h6>
											<span className="text-accent-foreground">
												Manage your event's pages & forms
											</span>
										</div>
									</div>
									<Separator />
								</>
							) : null}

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
										!event.cancelledAt ? 'fill-primary' : 'fill-secondary-200',
									)}
								/>
								<div className="flex flex-col justify-center">
									<h6
										className={cn('mb-0 !leading-4 !text-base font-semibold', {
											'group-hover:text-primary': !event.cancelledAt,
										})}
									>
										Manage guest list
									</h6>
									<span className="text-accent-foreground">
										Optimize your guest list
									</span>
								</div>
							</div>

							<Separator />

							{ownedEvent ? (
								<>
									<div className="relative">
										{isHydrated ? (
											<Accordion
												type="single"
												collapsible
												disabled={!!event.cancelledAt}
											>
												<AccordionItem
													value="campaign"
													className="border-0 pb-0"
												>
													<AccordionTrigger
														className="p-0 !no-underline px-6 py-8 w-full h-full relative group hover:bg-secondary-100"
														hideIcon
													>
														<div className="flex items-center justify-between gap-3">
															<div className="flex items-center gap-3">
																<MessageBubbleIcon
																	className={cn(
																		'[&>path#fire]:fill-secondary-200 size-12',
																		{
																			'[&>path#fire]:fill-primary':
																				guestCount > 0 && !event.cancelledAt,
																		},
																	)}
																/>
																<div className="flex flex-col justify-center items-start">
																	<h6
																		className={cn(
																			'mb-0 !leading-4 !text-base font-semibold text-left',
																			{
																				'group-hover:text-primary':
																					guestCount > 0 && !event.cancelledAt,
																			},
																		)}
																	>
																		Manage communication
																	</h6>
																	<span className="text-accent-foreground text-left">
																		Manage communication with your guests
																	</span>
																</div>
															</div>
														</div>
													</AccordionTrigger>
													<AccordionContent className="pb-0">
														<Separator />
														<Link
															to={`/events/${eventId}/communication/email?commType=${CommTypeSchema.Values.automated}`}
															prefetch="intent"
															className={cn(
																buttonVariants({variant: 'ghost'}),
																'w-full flex items-center gap-3 justify-start hover:bg-white h-auto py-4',
															)}
														>
															<RocketIcon className="size-6" /> Manage automated
															templates
														</Link>
														<Separator />
														<Link
															to={`/events/${eventId}/communication/email?commType=${CommTypeSchema.Values.campaign}`}
															prefetch="intent"
															className={cn(
																buttonVariants({variant: 'ghost'}),
																'w-full flex items-center gap-3 justify-start hover:bg-white h-auto py-4',
															)}
														>
															<TemplateIcon className="size-6" /> Manage
															campaign templates
														</Link>
														<Separator />
														<Link
															to={`/events/${eventId}/communication/summary`}
															prefetch="intent"
															className={cn(
																buttonVariants({variant: 'ghost'}),
																'w-full flex items-center gap-3 justify-start hover:bg-white h-auto py-4',
															)}
														>
															<BroadcastIcon className="size-6" /> Manage
															communication
														</Link>
														<Separator />
														<Link
															to={`/events/${eventId}/communication/blast`}
															prefetch="intent"
															className={cn(
																buttonVariants({variant: 'ghost'}),
																'w-full flex items-center gap-3 justify-start hover:bg-white h-auto py-4',
															)}
														>
															<ZapIcon className="size-6" /> Blast your guests
														</Link>
													</AccordionContent>
												</AccordionItem>
											</Accordion>
										) : (
											// ? Placeholder with identical structure to prevent layout shifts
											<div className="px-6 py-8">
												<div className="flex items-center justify-between gap-3">
													<div className="flex items-center gap-3">
														<MessageBubbleIcon
															className={cn(
																'[&>path#fire]:fill-secondary-200 size-12',
																{
																	'[&>path#fire]:fill-primary':
																		guestCount > 0 && !event.cancelledAt,
																},
															)}
														/>
														<div className="flex flex-col justify-center items-start">
															<h6
																className={cn(
																	'mb-0 !leading-4 !text-base font-semibold',
																	{
																		'text-primary':
																			guestCount > 0 && !event.cancelledAt,
																	},
																)}
															>
																Manage communication
															</h6>
															<span className="uppercase font-heading text-accent-foreground text-left">
																Manage communication with your guests
															</span>
														</div>
													</div>
												</div>
											</div>
										)}
									</div>

									<Separator />
								</>
							) : null}

							{ownedEvent ? (
								<>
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
													<span className="text-accent-foreground">
														Create and manage workshops for your event
													</span>
												</div>
											</div>
										</div>
									</div>

									<Separator />
								</>
							) : null}

							<div className="relative">
								<Accordion
									type="single"
									collapsible
									disabled={!!event.cancelledAt}
								>
									<AccordionItem value="campaign" className="border-0 pb-0">
										<AccordionTrigger
											className="p-0 !no-underline px-6 py-8 w-full h-full relative group hover:bg-secondary-100"
											hideIcon
										>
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
												<div className="flex flex-col items-start text-start">
													<h6
														className={cn(
															'mb-0 !leading-4 !text-base font-semibold',
															{
																'group-hover:text-primary':
																	guestCount > 0 && !event.cancelledAt,
															},
														)}
													>
														Event Analytics
													</h6>
													<span className="text-accent-foreground">
														View analytics for your event
													</span>
												</div>
											</div>
											{guestCount === 0 ? (
												<LockIcon className="size-8" />
											) : null}
										</AccordionTrigger>
										<AccordionContent className="pb-0">
											<Separator />
											<Link
												to={`/events/${eventId}/analytics/event`}
												prefetch="intent"
												className={cn(
													buttonVariants({variant: 'ghost'}),
													'w-full justify-start hover:bg-white h-auto py-4',
												)}
											>
												<DashboardIcon className="size-6" /> Event
											</Link>
											<Separator />
											<Link
												to={`/events/${eventId}/analytics/pages/landing`}
												prefetch="intent"
												className={cn(
													buttonVariants({variant: 'ghost'}),
													'w-full justify-start hover:bg-white h-auto py-4',
												)}
											>
												<ModernTvIcon className="size-6" /> Pages
											</Link>
										</AccordionContent>
									</AccordionItem>
								</Accordion>
							</div>
						</Card>
					</div>
				</TooltipTrigger>

				<TooltipContent
					side="bottom"
					className="border-black hidden lg:flex items-center gap-2"
					sideOffset={10}
				>
					<TooltipArrow className="fill-black" width={20} height={10} />
					<LockIcon />{' '}
					{event.cancelledAt
						? 'Event cancelled'
						: 'Add guests to your event to access the Event Analytics'}
				</TooltipContent>
			</Tooltip>
		</>
	)
}
