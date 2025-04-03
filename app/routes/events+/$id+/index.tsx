import {invariantResponse} from '@epic-web/invariant'
import {Cancel01Icon, EyeIcon} from '@hugeicons/react'
import {EventType, ReviewStatus} from '@prisma/client'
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
import {CalendarDropdown} from '~/components/calendar-dropdown'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {EventActions} from '~/components/events/event-actions'
import {EventAddress} from '~/components/events/event-address'
import {EventCountdown} from '~/components/events/event-countdown'
import {EventFloatingMenu} from '~/components/events/event_floating_menu'
import {ShareEventDialog} from '~/components/share_event_dialog'
import {Badge} from '~/components/ui/badge'
import {Button, buttonVariants} from '~/components/ui/button'
import {H1} from '~/components/ui/heading'
import {Link} from '~/components/ui/link'
import {Separator} from '~/components/ui/separator'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {cn} from '~/utils/misc/misc'
import {getLocaleFromRequest} from '~/utils/web-http/request.server'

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

	const {client} = await requireUser(request)
	const locale = getLocaleFromRequest(request)
	const event = await prisma.event.findUnique({
		where: {id, clientId: client.id},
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

	const {client} = await requireUser(request)
	await validatePostRequest(request)

	await prisma.event
		.update({
			where: {id, clientId: client.id},
			data: {cancelledAt: new Date()},
		})
		.catch(async () => {
			throw await redirectWithToast('/events', {
				status: 'error',
				description: 'Failed to cancel the event',
			})
		})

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
									{event.type === EventType.OWNED ? (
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
									) : null}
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

									<div className="flex items-center gap-3 justify-start flex-wrap">
										<CalendarDropdown event={event} showLocation />
										<EventAddress address={event.address} />
									</div>
									{event.type === EventType.OWNED ? (
										<Link
											to=".?share=true"
											className={cn(
												buttonVariants({variant: 'primary'}),
												'flex-1 md:hidden',
											)}
										>
											Share event
										</Link>
									) : null}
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
					eventId={event.id}
					eventType={event.type}
					cancelled={!!event.cancelledAt}
					guestCount={event._count.guests}
					className="lg:hidden"
					waitlistEnabled={!!event.waitlistEnabledAt}
				/>
			</div>
		</>
	)
}
