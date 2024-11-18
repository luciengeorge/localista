import {invariantResponse} from '@epic-web/invariant'
import {
	Delete02Icon,
	PencilEdit01Icon,
	PinLocation03Icon,
	SentIcon,
	SquareArrowUpRightIcon,
} from '@hugeicons/react'
import {
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import {createMapLink} from 'create-map-link'
import {format, formatISO, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useCallback, useEffect, useRef, useState} from 'react'
import calendarStylesheetUrl from '~/assets/stylesheets/calendar.css?url'
import {Calendar} from '~/components/calendar'
import {CalendarDropdown} from '~/components/calendar_dropdown'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {EventCountdown} from '~/components/event_countdown'
import {H1} from '~/components/h1'
import {AppleIcon} from '~/components/icons/apple_icon'
import {BroadcastIcon} from '~/components/icons/broadcast_icon'
import {EnvelopePlusIcon} from '~/components/icons/envelope_plus_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {RocketIcon} from '~/components/icons/rocket_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {Button, buttonVariants} from '~/components/ui/button'
import {Card} from '~/components/ui/card'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import {Input} from '~/components/ui/input'
import {Separator} from '~/components/ui/separator'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {formatAddress} from '~/utils/event_address'
import {validatePostRequest} from '~/utils/forms.server'
import {
	cn,
	formatTime,
	getAbbreviation,
	getEventPublicUrl,
	getLocaleFromRequest,
} from '~/utils/misc'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const EVENT_PATH_REGEX = /\/events\/(?<eventId>\w+)\/?.*/

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta &&
				!['og:title', 'description', 'og:description', 'og:url'].includes(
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
					templates: true,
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
		.delete({
			where: {id, clientId: client.id},
		})
		.catch(async () => {
			throw await redirectWithToast('/events', {
				status: 'error',
				description: 'Failed to delete the event',
			})
		})

	return await redirectWithToast('/events', {
		status: 'success',
		description: 'The event has been successfully deleted',
	})
}

export default function EventPDP() {
	const {event, locale, client} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const [imageLoaded, setImageLoaded] = useState(false)
	const [copied, setCopied] = useState(false)
	const address = event.address
		? formatAddress(event.address, {street: true})
		: null
	const cityAndCountry = event.address
		? `${event.address.city}, ${event.address.country}`
		: null
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const beginningStartDate = startOfDay(startDate)
	const beginningEndDate = startOfDay(endDate)
	const sameDay = isEqual(beginningStartDate, beginningEndDate)
	const formatString = 'iiii, MMM do'
	const formattedStartDate = format(startDate, formatString)
	const formattedEndDate = format(endDate, formatString)

	const mapLink = createMapLink('search', {
		provider: 'google',
		query:
			event.address?.latitude && event.address?.longitude
				? {
						latitude: event.address.latitude,
						longitude: event.address.longitude,
					}
				: address,
	})
	const description = convert(event.description || '')
	const calendarEvent = {
		title: event.title,
		description: description,
		start: formatISO(event.startDate),
		end: formatISO(event.endDate),
		location: address || '',
	}
	const googleCalendarLink = google(calendarEvent)
	const appleCalendarLink = ics(calendarEvent)
	const outlookCalendarLink = outlook(calendarEvent)
	const office365CalendarLink = office365(calendarEvent)
	const yahooCalendarLink = yahoo(calendarEvent)
	const inputRef = useRef<HTMLInputElement>(null)
	const calendarLinks = [
		{
			name: 'Google',
			to: googleCalendarLink,
			Icon: GoogleCalendarIcon,
		},
		{
			name: 'Apple',
			to: appleCalendarLink,
			Icon: AppleIcon,
		},
		{
			name: 'Outlook',
			to: outlookCalendarLink,
			Icon: OutlookIcon,
		},
		{
			name: 'Microsoft',
			to: office365CalendarLink,
			Icon: MicrosoftIcon,
		},
		{
			name: 'Yahoo',
			to: yahooCalendarLink,
			Icon: YahooIcon,
		},
	]

	const copyToClipboard = useCallback(() => {
		if (inputRef.current) {
			inputRef.current.select()
			inputRef.current.setSelectionRange(0, 99999)
			navigator.clipboard.writeText(inputRef.current.value)
			setCopied(true)
		}
	}, [])

	useEffect(() => {
		if (copied) {
			setTimeout(() => setCopied(false), 1000)
		}
	}, [copied])

	return (
		<>
			<div className="grid grid-cols-1 md:grid-cols-8 gap-10">
				<div className="flex flex-col gap-3 col-span-1 md:col-span-5 order-2 sm:order-1 border p-6 rounded-xl ">
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between">
							<H1 className="mb-0 shrink-0">{event.title}</H1>
							<div className="flex items-center w-full justify-end gap-3 order-1 md:order-2">
								<TooltipProvider>
									<Tooltip>
										<TooltipTrigger asChild>
											<Link
												to="./edit"
												className={cn(
													buttonVariants({variant: 'link', size: 'icon'}),
													'px-0 bg-accent text-secondary-700 hover:text-primary',
												)}
											>
												<span className="sr-only">Edit</span>
												<PencilEdit01Icon className="size-6" />
											</Link>
										</TooltipTrigger>
										<TooltipContent>Edit event</TooltipContent>
									</Tooltip>
								</TooltipProvider>

								<TooltipProvider>
									<Tooltip>
										<TooltipTrigger asChild>
											<Button
												type="button"
												variant="link-destructive"
												size="icon"
												className="p-0 bg-accent text-destructive group focus:outline-none text-xs"
												onClick={() => setOpen(true)}
											>
												<span className="sr-only">Delete</span>
												<Delete02Icon className="size-6" />
											</Button>
										</TooltipTrigger>
										<TooltipContent>Delete event</TooltipContent>
									</Tooltip>
								</TooltipProvider>

								<ConfirmDeleteDialog
									id={event.id}
									open={open}
									setOpen={setOpen}
									resource="event"
								/>
							</div>
						</div>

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
								<div className="flex items-center gap-3">
									<Calendar
										date={event.startDate}
										tz={event.timezone}
										className="shrink-0"
									/>
									<div className="flex flex-col justify-center">
										<p className="text-base font-semibold">
											{sameDay
												? formattedStartDate
												: `${formattedStartDate} - ${formattedEndDate}`}
										</p>
										<p className="text-base font-semibold">
											{formatTime(startDate, locale)} -{' '}
											{formatTime(endDate, locale)}{' '}
											{getAbbreviation(event.timezone)}
										</p>
									</div>
								</div>
								<div className="group">
									{address ? (
										<Link
											target="_blank"
											className="group-hover:text-primary flex items-center gap-3"
											to={mapLink}
										>
											<div className="flex items-center justify-center size-11 shrink-0 bg-accent border border-primary rounded-lg">
												<PinLocation03Icon
													className="size-5 text-primary"
													variant="solid"
												/>
											</div>
											<div className="flex flex-col">
												<div className="flex items-center gap-3">
													<span className="font-semibold text-base">
														{address}
													</span>
												</div>
												<span className="font-semibold text-base">
													{cityAndCountry}{' '}
													<SquareArrowUpRightIcon className="size-5 inline-block" />
												</span>
											</div>
										</Link>
									) : (
										<p className="italic">No address provided</p>
									)}
								</div>
								<CalendarDropdown calendarLinks={calendarLinks} />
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
				<div className="order-1 sm:order-2 col-span-1 md:col-span-3">
					<Card
						className="relative
            after:absolute after:-z-[2] after:top-2 after:left-2 after:right-[-8px]
            after:bottom-[-8px] after:bg-accent after:border after:rounded-xl"
					>
						<Dialog>
							<DialogTrigger asChild>
								<div className="px-6 py-8 flex items-center gap-3 w-full h-full relative group hover:bg-secondary-100 rounded-t-xl cursor-pointer">
									<BroadcastIcon className="fill-secondary-200 group-hover:fill-primary size-12" />
									<div className="flex flex-col justify-center">
										<span className="group-hover:text-primary font-semibold">
											Share event
										</span>
										<span className="text-secondary-700">
											Tell your audience about your event
										</span>
									</div>
								</div>
							</DialogTrigger>
							<DialogContent>
								<div className="sm:flex sm:items-center">
									<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
										<SentIcon
											className="h-6 w-6 text-primary"
											aria-hidden="true"
										/>
									</div>
									<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
										<DialogHeader>
											<DialogTitle>Share event</DialogTitle>
										</DialogHeader>
									</div>
								</div>
								<div className="flex items-center gap-3">
									<Input
										value={getEventPublicUrl({
											eventId: event.id,
											clientSlug: client.slug,
											externalUrl: event.externalLandingPageUrl,
										})}
										readOnly
										ref={inputRef}
									/>
									<TooltipProvider>
										<Tooltip open={copied}>
											<TooltipTrigger asChild>
												<Button type="button" onClick={copyToClipboard}>
													Copy
												</Button>
											</TooltipTrigger>
											<TooltipContent>Copied</TooltipContent>
										</Tooltip>
									</TooltipProvider>
								</div>
							</DialogContent>
						</Dialog>

						<Separator />

						<div className="px-6 py-8 flex items-center gap-3 w-full h-full relative group hover:bg-secondary-100">
							<Link
								to={`/events/${event.id}/guests`}
								className="p-0 w-full absolute inset-0"
								prefetch="intent"
							>
								<span className="sr-only">Manage guest list</span>
							</Link>
							<EnvelopePlusIcon className="fill-secondary-200 group-hover:fill-primary [&>path#letter]:fill-secondary-200 group-hover:[&>path#letter]:fill-secondary-500 size-12" />
							<div className="flex flex-col justify-center">
								<span className="group-hover:text-primary font-semibold">
									Manage guest list
								</span>
								<span className="text-secondary-700">
									Optimize your guest list
								</span>
							</div>
						</div>

						<Separator />

						<div className="px-6 py-8 flex items-center gap-3 w-full h-full relative group hover:bg-secondary-100 rounded-b-xl">
							<Link
								to={`/events/${event.id}/campaigns`}
								className="p-0 w-full absolute inset-0"
								prefetch="intent"
							>
								<span className="sr-only">Setup campaign</span>
							</Link>
							<RocketIcon className="[&>path#fire]:fill-secondary-200 group-hover:[&>path#fire]:fill-primary size-12" />
							<div className="flex flex-col justify-center">
								<span className="group-hover:text-primary font-semibold">
									Setup campaign
								</span>
								<span className="text-secondary-700">
									Create a campaign to promote your event
								</span>
							</div>
						</div>
					</Card>
				</div>
			</div>
		</>
	)
}
