import {invariantResponse} from '@epic-web/invariant'
import {Cancel01Icon, EyeIcon} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useState} from 'react'
import calendarStylesheetUrl from '~/assets/stylesheets/calendar.css?url'
import {CalendarDropdown} from '~/components/calendar_dropdown'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {EventActions} from '~/components/event_actions'
import {EventAddress} from '~/components/event_address'
import {EventCountdown} from '~/components/event_countdown'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {H1} from '~/components/h1'
import {ShareEventDialog} from '~/components/share_event_dialog'
import {Badge} from '~/components/ui/badge'
import {Button, buttonVariants} from '~/components/ui/button'
import Link from '~/components/ui/link'
import {Separator} from '~/components/ui/separator'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {sendEventCancelledEmailTask} from '~/tasks/send_event_cancelled_email_task'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn, getLocaleFromRequest} from '~/utils/misc'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const EVENT_PATH_REGEX = /\/events\/(?!p\/)(?<eventId>\w+)\/?.*/

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url', 'description', 'og:description'].includes(
					meta.name as string,
				),
		)

	return [
		...parentMeta,
		{
			title: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'description',
			property: 'description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:description',
			property: 'og:description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}`,
		},
	]
}

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: calendarStylesheetUrl}]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client, user} = await requireUser(request)
	const locale = getLocaleFromRequest(request)
	const event = await prisma.event.findUnique({
		where: {id, ...(user.admin ? {} : {clientId: client.id})},
		omit: {
			createdAt: true,
			updatedAt: true,
		},
		include: {
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
					latitude: true,
					longitude: true,
				},
			},
			_count: {
				select: {
					guests: true,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {url: true},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return {event, locale, client, apiKey: process.env.GOOGLE_MAPS_API_KEY}
}

export async function action({request, params}: ActionFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client, user} = await requireUser(request)
	await validatePostRequest(request)

	const event = await prisma.event
		.update({
			where: {id, ...(user.admin ? {} : {clientId: client.id})},
			data: {cancelledAt: new Date()},
			select: {
				id: true,
				startDate: true,
				endDate: true,
				title: true,
				description: true,
				externalLandingPageUrl: true,
				timezone: true,
				cancelledAt: true,
				draft: true,
				campaignSentAt: true,
				client: {
					select: {
						id: true,
						slug: true,
						defaultEmailAccount: {
							select: {
								email: true,
								accountId: true,
								user: {
									select: {
										firstName: true,
										lastName: true,
									},
								},
							},
						},
					},
				},
				user: {
					select: {
						firstName: true,
						lastName: true,
						email: true,
					},
				},
				address: {
					select: {
						street: true,
						street2: true,
						city: true,
						state: true,
						postalCode: true,
						country: true,
						latitude: true,
						longitude: true,
					},
				},
				guests: {
					select: {
						id: true,
						contact: {
							select: {
								email: true,
								firstName: true,
								lastName: true,
							},
						},
					},
					where: {
						OR: [{rsvp: Rsvp.YES}, {rsvp: Rsvp.MAYBE}],
					},
				},
				image: {
					select: {
						id: true,
						variants: {
							select: {url: true},
						},
					},
				},
			},
		})
		.catch(async () => {
			throw await redirectWithToast('/events', {
				status: 'error',
				description: 'Failed to cancel the event',
			})
		})

	if (event.guests.length > 0) {
		await sendEventCancelledEmailTask.batchTrigger(
			event.guests.map(guest => ({
				payload: {
					guest,
					event,
				},
			})),
		)
	}

	return await redirectWithToast('/events', {
		status: 'success',
		description: 'The event has been successfully cancelled',
	})
}

export default function EventPDP() {
	const {event} = useLoaderData<typeof loader>()
	const [imageLoaded, setImageLoaded] = useState(false)
	const [open, setOpen] = useState(false)
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)

	return (
		<>
			<ShareEventDialog />
			<div className="grid grid-cols-1 lg:grid-cols-8 gap-8">
				<div className="col-span-1 lg:col-span-5">
					<div className="border p-6 rounded-xl flex flex-col gap-3 ">
						<div className="flex flex-col gap-3">
							<div className="flex items-start justify-between max-w-full overflow-hidden text-ellipsis gap-3">
								<H1 className="mb-0 font-unbounded text-3xl sm:text-4xl md:text-5xl text-ellipsis overflow-hidden text-wrap">
									{event.title}
								</H1>
								<div className="flex items-center gap-x-2">
									<Tooltip>
										<TooltipTrigger asChild>
											<Link
												to={`/events/p/${event.id}`}
												size="icon"
												className="p-0 focus:outline-none text-xs shrink-0"
											>
												<span className="sr-only">Preview event page</span>
												<EyeIcon className="size-5" />
											</Link>
										</TooltipTrigger>
										<TooltipContent>Preview event page</TooltipContent>
									</Tooltip>
									{event.cancelledAt ? null : (
										<>
											<Tooltip>
												<TooltipTrigger asChild>
													<Button
														type="button"
														variant="link-destructive"
														size="icon"
														className="p-0 hover:bg-accent text-destructive group focus:outline-none text-xs shrink-0"
														onClick={() => setOpen(true)}
													>
														<span className="sr-only">Cancel event</span>
														<Cancel01Icon className="size-6" />
													</Button>
												</TooltipTrigger>
												<TooltipContent>Cancel event</TooltipContent>
											</Tooltip>
											<ConfirmDeleteDialog
												id={event.id}
												open={open}
												setOpen={setOpen}
												resource="event"
												title="Cancel this event?"
												description="Are you sure you want to cancel this event? This action is irreversible and will notify all guests of the cancellation."
												action="Cancel event"
												cancelText="Keep event"
												longPress
											/>
										</>
									)}
								</div>
							</div>
							<Badge
								className="w-fit"
								variant={
									event.cancelledAt
										? 'destructive'
										: event.draft
											? 'secondary'
											: 'success'
								}
							>
								{event.cancelledAt
									? 'cancelled'
									: event.draft
										? 'draft'
										: 'live'}
							</Badge>

							<div className="grid grid-cols-8 gap-3 h-min">
								<div
									className={cn(
										'flex flex-col gap-3 order-2 lg:order-1 col-span-8',
										{'lg:col-span-6': event.image?.variants[0].url},
									)}
								>
									<EventCountdown
										startDate={startDate}
										endDate={endDate}
										timezone={event.timezone}
									/>
									<div className="flex items-center justify-between gap-3">
										<CalendarDropdown event={event} />
										<Link
											to=".?share=true"
											className={cn(
												buttonVariants({variant: 'primary'}),
												'flex-1 md:hidden',
											)}
										>
											Share event
										</Link>
									</div>
									<EventAddress address={event.address} />
								</div>
								{event.image?.variants[0].url ? (
									<img
										src={event.image.variants[0].url}
										alt={event.title}
										onLoad={() => setImageLoaded(true)}
										loading="lazy"
										className={cn(
											'mx-auto border object-cover object-center rounded-lg col-span-8 lg:col-span-2 order-1 lg:order-2',
											{
												'animate-bg-pulse': !imageLoaded,
											},
										)}
									/>
								) : null}
							</div>
						</div>

						<div>
							<h2 className="font-semibold leading-7 text-primary mb-3 text-base">
								Description
							</h2>
							<Separator />
						</div>

						{event.description && convert(event.description) ? (
							<article
								className="prose prose-body lg:prose-xl [&>p]:leading-6 float-left"
								dangerouslySetInnerHTML={{
									__html: event.description,
								}}
							/>
						) : (
							<article className="italic text-secondary-700">
								No description provided
							</article>
						)}
					</div>
				</div>
				<div className="lg:col-span-3">
					<EventActions />
				</div>
				<EventFloatingMenu
					cancelled={!!event.cancelledAt}
					eventId={event.id}
					guestCount={event._count.guests}
					className="lg:hidden"
				/>
			</div>
		</>
	)
}
