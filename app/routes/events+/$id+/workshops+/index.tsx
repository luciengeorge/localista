import {invariantResponse} from '@epic-web/invariant'
import {
	Delete02Icon,
	Hexagon01Icon,
	MoreVerticalCircle01Icon,
	PencilEdit01Icon,
	PlusSignSquareIcon,
} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {
	Link,
	Outlet,
	redirect,
	useFetcher,
	useLoaderData,
} from '@remix-run/react'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '~/components/ui/accordion'
import {Button} from '~/components/ui/button'
import {H2} from '~/components/ui/heading'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

import {ReviewStatus, WorkshopType} from '@prisma/client'
import {parseAsString, useQueryState} from 'nuqs'
import pluralize from 'pluralize'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {z} from 'zod'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {type action as workshopDeleteAction} from '~/routes/api+/workshops+/$id'
import {cn} from '~/utils/misc'

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: `${data?.event ? data.event.title + ' workshops' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title + ' workshops' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/workshops`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		user,
		client: {id: clientId},
	} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})
	const url = new URL(request.url)
	const tab =
		url.searchParams.get('tab')?.toUpperCase() ?? WorkshopType.WORKSHOP
	const parsedTab = z.nativeEnum(WorkshopType).safeParse(tab)
	if (!parsedTab.success) {
		return redirect(`/events/${eventId}/workshops`)
	}

	const event = await prisma.event.findUnique({
		where: {id: eventId, ...(user.admin ? {} : {clientId})},
		select: {
			id: true,
			title: true,
			clientId: true,
			campaignSentAt: true,
			endDate: true,
			cancelledAt: true,
			type: true,
			waitlistEnabledAt: true,
			_count: {
				select: {
					guests: {
						where: {
							OR: [
								{
									event: {waitlistEnabledAt: {not: null}},
									reviewStatus: ReviewStatus.APPROVED,
								},
								{event: {waitlistEnabledAt: null}},
							],
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const clientUsers = await prisma.user.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			firstName: true,
			lastName: true,
		},
	})

	const workshops = await prisma.workshop.findMany({
		where: {
			eventId,
			type: parsedTab.data,
		},
		select: {
			id: true,
			title: true,
			description: true,
			eventId: true,
			sessions: {
				select: {
					id: true,
					plannedStartTime: true,
					plannedEndTime: true,
					startedAt: true,
					endedAt: true,
					host: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
					attendances: {
						select: {
							id: true,
							guest: {
								select: {
									id: true,
									contact: {
										select: {
											id: true,
											firstName: true,
											lastName: true,
											email: true,
											image: {
												select: {
													id: true,
													variants: {
														select: {
															url: true,
														},
													},
												},
											},
										},
									},
								},
							},
						},
					},
				},
			},
		},
	})

	return {
		event,
		eventId: event.id,
		workshops,
		clientUsers,
	}
}

export default function Workshops() {
	const {event, workshops} = useLoaderData<typeof loader>()
	const [focusedWorkshop, setFocusedWorkshop] = useQueryState('workshop')
	const [currentTab] = useQueryState(
		'tab',
		parseAsString.withDefault(WorkshopType.WORKSHOP.toLowerCase()),
	)

	const csrfToken = useAuthenticityToken()
	const deleteFetcher = useFetcher<typeof workshopDeleteAction>()

	async function deleteWorkshopSubmit(workshopId: string) {
		if (!workshopId) return

		if (deleteFetcher.state === 'idle') {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			deleteFetcher.submit(formData, {
				action: `/api/workshops/${workshopId}`,
				method: 'POST',
			})
		}
	}

	const tabs = [
		{label: 'Workshops', value: 'workshop'},
		{label: 'Visits', value: 'visit'},
	]

	return (
		<>
			<div className="space-y-3">
				<div className="w-full sm:flex items-center justify-between">
					<H2 className="mb-0">Your Workshops</H2>
				</div>
				<p>
					{workshops.length > 0
						? "Manage your event's workshops"
						: 'Add workshops to your event'}
				</p>
				<nav className="flex gap-x-8 w-full items-center relative mb-3 overflow-x-auto">
					{tabs.map(tab => (
						<Link
							key={tab.value}
							to={`?tab=${tab.value}`}
							className={cn(
								'group inline-flex items-center border-b-2 py-4 px-1 text-sm font-medium shrink-0 z-10 gap-3',
								tab.value === currentTab
									? 'border-primary text-primary'
									: 'border-transparent text-muted-foreground hover:text-primary',
							)}
						>
							{tab.label}
						</Link>
					))}
				</nav>
				<Link
					to={`/events/${event.id}/workshops/new`}
					className="flex items-center gap-x-2 justify-start px-0 hover:text-primary hover:bg-transparent"
					onClick={() => false}
				>
					<PlusSignSquareIcon className="size-4" />
					<span className="text-base">Add a workshop</span>
				</Link>
				<div className="flex flex-col">
					<>
						<Accordion
							type="single"
							collapsible
							value={focusedWorkshop ?? ''}
							onValueChange={newValue => setFocusedWorkshop(newValue || null)}
						>
							{workshops.map(workshop => (
								<AccordionItem key={workshop.id} value={workshop.id}>
									<AccordionTrigger className="px-0">
										<div className="flex w-full items-center justify-between">
											<div className="!text-left">
												<p className="md:text-lg font-heading !text-left">
													{workshop.title}
												</p>
												<span className="text-muted-foreground text-sm">
													{workshop.sessions.length === 0
														? 'No sessions'
														: pluralize(
																'session',
																workshop.sessions.length,
																true,
															)}
												</span>
											</div>

											<Tooltip>
												<TooltipTrigger>
													<DropdownMenu>
														<DropdownMenuTrigger asChild>
															<Button
																type="button"
																variant="ghost"
																size="icon"
																className="p-0 hover:bg-accent group focus:outline-none text-xs mr-2"
															>
																<span className="sr-only">more options</span>
																<MoreVerticalCircle01Icon className="size-4" />
															</Button>
														</DropdownMenuTrigger>
														<DropdownMenuContent align="end">
															<DropdownMenuItem asChild>
																<Link
																	to={`/events/${event.id}/workshops/${workshop.id}/edit?workshop=${workshop.id}`}
																	className="w-full flex items-center gap-x-2"
																>
																	<PencilEdit01Icon className="size-4" />
																	<span>Edit</span>
																</Link>
															</DropdownMenuItem>
															<DropdownMenuItem asChild>
																<ConfirmDialog
																	title="Delete Workshop?"
																	description="Are you sure you want to delete this Workshop? All sessions will also be lost. This action is permanent and cannot be undone."
																	variant="destructive"
																	onConfirm={() =>
																		deleteWorkshopSubmit(workshop.id)
																	}
																>
																	<Button
																		type="button"
																		variant="link-destructive"
																		className="w-full hover:bg-secondary-100 flex items-center text-destructive group focus:outline-none text-xs h-auto justify-start px-2 py-1.5"
																	>
																		<Delete02Icon className="size-4" />
																		<span>Delete</span>
																	</Button>
																</ConfirmDialog>
															</DropdownMenuItem>
														</DropdownMenuContent>
													</DropdownMenu>
												</TooltipTrigger>
												<TooltipContent>View more options</TooltipContent>
											</Tooltip>
										</div>
									</AccordionTrigger>
									<AccordionContent className="bg-accent p-4 rounded-lg">
										{workshop.description ? (
											<p className="w-full text-xs text-secondary pb-2 border-b mb-2">
												{workshop.description}
											</p>
										) : null}
										<div className="flex flex-col gap-y-2">
											{workshop.sessions.map((session, index) => (
												<Link
													key={session.id}
													to={`/events/${workshop.eventId}/workshops/${workshop.id}/sessions/${session.id}`}
													className="w-full flex items-center justify-start gap-x-2 font-medium font-heading text-gray-900 "
												>
													<Hexagon01Icon className="size-4 fill-primary" />
													<span className="text-base">Session {index + 1}</span>
												</Link>
											))}
											<Link
												to={`/events/${workshop.eventId}/workshops/${workshop.id}/sessions/new${focusedWorkshop ? `?workshop=${focusedWorkshop}` : ''}`}
												className="flex items-center gap-x-2 justify-start hover:text-primary hover:bg-transparent"
												onClick={() => false}
											>
												<PlusSignSquareIcon className="size-4" />
												<span className="text-base">Add a session</span>
											</Link>
										</div>
									</AccordionContent>
								</AccordionItem>
							))}
						</Accordion>
					</>
				</div>
			</div>
			<EventFloatingMenu
				eventId={event.id}
				eventType={event.type}
				guestCount={event._count.guests}
				cancelled={!!event.cancelledAt}
				waitlistEnabled={!!event.waitlistEnabledAt}
			/>
			<Outlet />
		</>
	)
}
