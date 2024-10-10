import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	ArrowDown01Icon,
	Cancel01Icon,
	PinLocation03Icon,
	QuestionIcon,
	SquareArrowUpRightIcon,
	Tick02Icon,
} from '@hugeicons/react'
import {Channel, Rsvp} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {
	Link,
	unstable_data as data,
	useActionData,
	useLoaderData,
} from '@remix-run/react'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import {createMapLink} from 'create-map-link'
import {format, formatISO, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useEffect, useState} from 'react'
import {z} from 'zod'
import {Calendar} from '~/components/calendar'
import {ContactAvatar} from '~/components/contact_avatar'
import {ErrorList, Field, Form} from '~/components/forms'
import {H1} from '~/components/h1'
import {AppleIcon} from '~/components/icons/apple_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {Button, buttonVariants} from '~/components/ui/button'
import {Dialog, DialogContent, DialogTrigger} from '~/components/ui/dialog'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {getUser} from '~/utils/auth.server'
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
import {createToastHeaders} from '~/utils/toast.server'

export const RsvpSchema = z.object({
	token: z.string().optional(),
	firstName: z.string(),
	lastName: z.string(),
	email: z
		.string()
		.email()
		.trim()
		.transform(v => v.toLowerCase()),
	intent: z.enum([Rsvp.YES, Rsvp.MAYBE, Rsvp.NO]),
	eventId: z.string(),
})

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	const user = await getUser(request)
	const locale = getLocaleFromRequest(request)
	const url = new URL(request.url)
	const subdomain = url.hostname.split('.')[0]
	const token = url.searchParams.get('token')
	invariantResponse(id, 'Invalid event ID', {status: 400})
	const guest = token
		? await prisma.guest.findUnique({
				where: {token},
				select: {
					token: true,
					contact: {select: {firstName: true, lastName: true, email: true}},
				},
			})
		: null

	const event = await prisma.event.findUnique({
		where: {id, ...(user ? {} : {draft: false})},
		select: {
			id: true,
			title: true,
			startDate: true,
			endDate: true,
			timezone: true,
			description: true,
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
					rsvp: true,
					contact: {
						select: {
							firstName: true,
							lastName: true,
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
				where: {
					rsvp: Rsvp.YES,
				},
			},
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			client: {
				select: {
					name: true,
					slug: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	if (
		process.env.NODE_ENV === 'production' &&
		subdomain !== event.client.slug
	) {
		throw redirect(getEventPublicUrl(event.id, event.client.slug))
	}

	return {
		event,
		locale,
		guest,
		apiKey: process.env.GOOGLE_MAPS_API_KEY,
	}
}

export async function action({request}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: RsvpSchema.transform(async (data, ctx) => {
			const guest =
				data.token || data.email
					? await prisma.guest.findFirst({
							where: {
								OR: [
									{token: data.token, eventId: data.eventId},
									{contact: {email: data.email}, eventId: data.eventId},
								],
							},
							select: {id: true},
						})
					: null
			const event = await prisma.event.findUnique({
				where: {id: data.eventId},
				select: {id: true, clientId: true},
			})
			if (!event) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: "Event doesn't exist",
				})
				return z.NEVER
			}
			return {
				...data,
				guest,
				event,
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {guest, event, ...rest} = submission.value

	if (guest?.id) {
		await prisma.guest
			.update({
				where: {id: guest.id, eventId: event.id},
				data: {
					rsvp: rest.intent,
				},
			})
			.catch(async () => {
				throw data(
					{
						status: 'error',
						result: submission.reply({
							formErrors: ['Something went wrong'],
						}),
					} as const,
					{
						status: 400,
						headers: await createToastHeaders({
							status: 'error',
							title: 'Something went wrong',
							description: "We couldn't save your RSVP",
						}),
					},
				)
			})

		return data({status: 'success', result: submission.value} as const, {
			status: 200,
			headers: await createToastHeaders({
				status: 'success',
				title: 'Thank you for your RSVP',
				description:
					rest.intent === Rsvp.YES
						? "We can't wait to see you at the event!"
						: Rsvp.MAYBE
							? 'We hope to see you at the event'
							: "We're sorry you can't make it to the event",
			}),
		})
	}

	await prisma.contact.create({
		data: {
			firstName: rest.firstName,
			lastName: rest.lastName,
			email: rest.email,
			clientId: event?.clientId,
			guests: {
				create: {
					eventId: event.id,
					rsvp: rest.intent,
					channel: Channel.EMAIL,
				},
			},
		},
	})

	return data({status: 'success', result: submission.value} as const, {
		status: 201,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Thank you for your RSVP',
			description:
				rest.intent === Rsvp.YES
					? "We can't wait to see you at the event!"
					: Rsvp.MAYBE
						? 'We hope to see you at the event'
						: "We're sorry you can't make it to the event",
		}),
	})
}

export default function PublicEvent() {
	const {event, locale, apiKey, guest} = useLoaderData<typeof loader>()
	const actionData = useActionData<typeof action>()
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const beginningStartDate = startOfDay(startDate)
	const beginningEndDate = startOfDay(endDate)
	const sameDay = isEqual(beginningStartDate, beginningEndDate)
	const [imageLoaded, setImageLoaded] = useState(false)
	const formatString = 'iiii, MMM do'
	const formattedStartDate = format(startDate, formatString)
	const formattedEndDate = format(endDate, formatString)
	const address = event.address
		? formatAddress(event.address, {street: true})
		: null
	const city = event.address?.city
	const addressDetails = event.address
		? formatAddress(event.address, {
				street: false,
				street2: false,
				city: true,
				state: true,
				postalCode: true,
				country: true,
			})
		: null
	const [mapLoaded, setMapLoaded] = useState(false)
	const [rsvpOpen, setRsvpOpen] = useState(false)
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

	const calendarAddress = event.address ? formatAddress(event.address) : null
	const calendarEvent = {
		title: event.title,
		description: event.description || '',
		start: formatISO(event.startDate),
		end: formatISO(event.endDate),
		location: calendarAddress || '',
	}
	const googleCalendarLink = google(calendarEvent)
	const appleCalendarLink = ics(calendarEvent)
	const outlookCalendarLink = outlook(calendarEvent)
	const office365CalendarLink = office365(calendarEvent)
	const yahooCalendarLink = yahoo(calendarEvent)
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
	const [form, fields] = useForm({
		constraint: getZodConstraint(RsvpSchema),
		lastResult: actionData?.status === 'error' ? actionData : undefined,
		defaultValue: {
			firstName: guest?.contact?.firstName,
			lastName: guest?.contact?.lastName,
			email: guest?.contact?.email,
			token: guest?.token,
			eventId: event.id,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: RsvpSchema})
		},
	})
	useEffect(() => {
		console.log(actionData)
		if (actionData?.status === 'success') {
			setRsvpOpen(false)
		}
	}, [actionData])

	return (
		<div className="w-full">
			<div className="grid grid-cols-1 md:grid-cols-2 place-content-center gap-10 w-full">
				<div className="flex flex-col gap-6">
					<H1 className="md:hidden">{event.title}</H1>
					<div
						className={cn('w-full rounded-lg', {
							'bg-secondary-100': !event.image?.variants[0]?.url,
						})}
					>
						<AspectRatio
							ratio={16 / 9}
							className="flex items-center justify-center"
						>
							{event.image?.variants?.[0]?.url ? (
								<img
									src={event.image.variants[0].url}
									alt={event.title}
									onLoad={() => setImageLoaded(true)}
									loading="lazy"
									className={cn(
										'w-full h-full object-cover object-center rounded-lg',
										{
											'animate-bg-pulse': !imageLoaded,
										},
									)}
								/>
							) : (
								<LocalistaEnvelope className="size-1/6" />
							)}
						</AspectRatio>
					</div>
					<div>
						<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
							Hosted by
						</h2>
						<p className="font-semibold">{event.client.name}</p>
					</div>
					<div>
						<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
							{event.guests.length} Going
						</h2>
						<div className="flex">
							{event.guests.slice(0, 10).map(guest => (
								<ContactAvatar contact={guest.contact} key={guest.id} />
							))}
							{event.guests.length > 10 ? <span>...</span> : null}
						</div>
					</div>
				</div>
				<div className="flex flex-col gap-6">
					<H1 className="hidden md:block">{event.title}</H1>
					<div className="flex flex-col gap-6">
						<div className="flex items-center gap-3">
							<Calendar date={event.startDate} tz={event.timezone} />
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
						<div className="group flex flex-col gap-6">
							{address ? (
								<Link
									target="_blank"
									className="group-hover:text-primary flex items-center gap-3"
									to={mapLink}
								>
									<div className="flex items-center justify-center size-11 bg-white/50 border border-primary rounded-lg">
										<PinLocation03Icon
											className="size-5 text-primary"
											variant="solid"
										/>
									</div>
									<div className="flex flex-col">
										<div className="flex items-center gap-3">
											<span className="font-semibold text-base">{address}</span>
											<SquareArrowUpRightIcon className="size-5" />
										</div>
										<span className="font-semibold text-base">{city}</span>
									</div>
								</Link>
							) : (
								<p className="italic">No address provided</p>
							)}
							<Popover>
								<PopoverTrigger
									className={cn(
										buttonVariants({variant: 'default'}),
										'w-max gap-3',
									)}
								>
									Add to Calendar <ArrowDown01Icon className="size-4" />
								</PopoverTrigger>
								<PopoverContent className="min-w-[180px]">
									{calendarLinks.map(({name, to, Icon}) => (
										<Link
											key={to}
											to={to}
											target="_blank"
											className={cn(
												buttonVariants({variant: 'link'}),
												'flex items-center gap-3 w-full text-left justify-start text-secondary-950 group hover:bg-background',
											)}
											download={name === 'Apple'}
										>
											<Icon className="size-4 group-hover:fill-primary" />
											<span className="group-hover:text-primary">{name}</span>
										</Link>
									))}
								</PopoverContent>
							</Popover>
						</div>
						<div>
							<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
								Description
							</h2>
							{event.description ? (
								<div
									className="prose prose-body lg:prose-xl [&>p]:leading-6"
									dangerouslySetInnerHTML={{
										__html: event.description,
									}}
								/>
							) : (
								<span className="italic text-secondary-700">
									No description provided
								</span>
							)}
						</div>
						{address ? (
							<div className="flex flex-col gap-3">
								<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
									Location
								</h2>
								<div className="flex flex-col">
									<p className="text-base font-semibold">{address}</p>
									<p>{addressDetails}</p>
								</div>
								<div className="flex flex-col gap-3">
									<AspectRatio ratio={2 / 1}>
										<iframe
											name="google-map"
											title="google-map"
											className={cn('w-full h-full rounded-md', {
												'animate-bg-pulse': !mapLoaded,
											})}
											style={{border: 0}}
											loading="lazy"
											onLoad={() => setMapLoaded(true)}
											allowFullScreen
											referrerPolicy="no-referrer-when-downgrade"
											src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodeURIComponent(address)}`}
										/>
									</AspectRatio>
								</div>
							</div>
						) : null}
					</div>
					<Dialog open={rsvpOpen} onOpenChange={setRsvpOpen}>
						<DialogTrigger className={buttonVariants({variant: 'primary'})}>
							RSVP
						</DialogTrigger>
						<DialogContent>
							<Form {...getFormProps(form)} method="POST">
								{fields.token.initialValue ? (
									<input {...getInputProps(fields.token, {type: 'hidden'})} />
								) : null}
								<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
								<Field
									inputProps={{
										...getInputProps(fields.email, {type: 'text'}),
										placeholder: 'Email',
										autoFocus: true,
									}}
									labelProps={{
										children: 'Email',
										htmlFor: fields.email.id,
									}}
									errors={fields.email.errors}
								/>
								<div className="grid grid-cols-2 gap-3">
									<Field
										inputProps={{
											...getInputProps(fields.firstName, {type: 'text'}),
											placeholder: 'First name',
										}}
										labelProps={{
											children: 'First name',
											htmlFor: fields.firstName.id,
										}}
										errors={fields.firstName.errors}
										className="col-span-2 sm:col-span-1"
									/>
									<Field
										inputProps={{
											...getInputProps(fields.lastName, {type: 'text'}),
											placeholder: 'Last name',
										}}
										labelProps={{
											children: 'Last name',
											htmlFor: fields.lastName.id,
										}}
										errors={fields.lastName.errors}
										className="col-span-2 sm:col-span-1"
									/>
								</div>
								<div className="grid grid-cols-3 gap-3 place-items-center">
									<Button
										type="submit"
										name="intent"
										value={Rsvp.YES}
										className="bg-emerald-600 hover:bg-emerald-700 size-16 rounded-full"
									>
										<span className="sr-only">going</span>
										<Tick02Icon />
									</Button>
									<Button
										type="submit"
										name="intent"
										value={Rsvp.MAYBE}
										variant="default"
										className="size-16 rounded-full"
									>
										<span className="sr-onl">maybe</span>
										<QuestionIcon />
									</Button>
									<Button
										type="submit"
										name="intent"
										value={Rsvp.NO}
										variant="link"
										className="text-destructive hover:bg-destructive-600 hover:text-white size-16 rounded-full border border-destructive"
									>
										<span className="sr-only">not going</span>
										<Cancel01Icon />
									</Button>
								</div>
								<ErrorList errors={form.errors} />
							</Form>
						</DialogContent>
					</Dialog>
				</div>
			</div>
		</div>
	)
}
