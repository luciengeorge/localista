import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	Alert01Icon,
	ArrowDown01Icon,
	Calendar03Icon,
	Cancel01Icon,
	CancelCircleIcon,
	CheckmarkCircle02Icon,
	PinLocation03Icon,
	Settings02Icon,
	SquareArrowUpRightIcon,
	Tick02Icon,
	UserQuestion02Icon,
} from '@hugeicons/react'
import {Channel, type EventConfig, Rsvp} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
	redirect,
} from '@remix-run/node'
import {Link, data, useActionData, useLoaderData} from '@remix-run/react'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import {createMapLink} from 'create-map-link'
import {format, formatISO, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useEffect, useState} from 'react'
import {z} from 'zod'
import coverAssetUrl from '~/assets/images/cover.png?url'
import {Calendar} from '~/components/calendar'
import {RsvpEmail} from '~/components/emails/rsvp_email'
import {ErrorList, Field, Form} from '~/components/forms'
import {GuestAvatar} from '~/components/guest_avatar'
import {H1} from '~/components/h1'
import {AppleIcon} from '~/components/icons/apple_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getUser} from '~/utils/auth.server'
import {isHighLuminance, isLowContrast} from '~/utils/colors'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email.server'
import {formatAddress} from '~/utils/event_address'
import {validatePostRequest} from '~/utils/forms.server'
import {
	cn,
	combineHeaders,
	formatTime,
	getAbbreviation,
	getEventPublicUrl,
	getLocaleFromRequest,
} from '~/utils/misc'
import {rsvpKey, rsvpStorage} from '~/utils/rsvp.server'
import {createToastHeaders} from '~/utils/toast.server'
import EventConfigForm from './__event_config_form'

interface RelativeFontSizeValue {
	toTailwindCn: string
	toPX: number
}

export interface RelativeFontSizeValues {
	smaller: RelativeFontSizeValue
	normal: RelativeFontSizeValue
	larger: RelativeFontSizeValue
}

// ? Edit these to change how the 'smaller'/'normal'/'larger' font size options  oaffect the associated conent on event page
export const RelativeFontSizeValuesByType: Record<
	'title' | 'accent' | 'text',
	RelativeFontSizeValues
> = {
	title: {
		smaller: {
			toTailwindCn: '!text-lg',
			toPX: 18,
		},
		normal: {
			toTailwindCn: '!text-2xl',
			toPX: 24,
		},
		larger: {
			toTailwindCn: '!text-5xl',
			toPX: 48,
		},
	},
	accent: {
		smaller: {
			toTailwindCn: '!text-sm',
			toPX: 14,
		},
		normal: {
			toTailwindCn: '!text-base',
			toPX: 16,
		},
		larger: {
			toTailwindCn: '!text-2xl',
			toPX: 24,
		},
	},
	text: {
		smaller: {
			toTailwindCn: '!text-xs',
			toPX: 12,
		},
		normal: {
			toTailwindCn: '!text-base',
			toPX: 16,
		},
		larger: {
			toTailwindCn: '!text-xl',
			toPX: 20,
		},
	},
}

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

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta &&
				![
					'og:title',
					'og:description',
					'description',
					'og:image',
					'og:url',
				].includes(meta.name as string),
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
			content: `https://app.localista.ai/events/p/${data?.event.id}`,
		},
		{
			name: 'og:image',
			property: 'og:image',
			content: data?.event.image?.variants[0]?.url || coverAssetUrl,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	const user = await getUser(request)
	const locale = getLocaleFromRequest(request)
	const url = new URL(request.url)
	const subdomain = url.hostname.split('.')[0]
	const token = url.searchParams.get('token')
	invariantResponse(id, 'Invalid event ID', {status: 400})

	const rsvpSession = await rsvpStorage.getSession(
		request.headers.get('cookie'),
	)
	const rsvped = rsvpSession.get(rsvpKey)
	const guest = rsvped
		? await prisma.guest.findUnique({
				where: {id: rsvped},
				select: {
					token: true,
					rsvp: true,
					contact: {select: {firstName: true, lastName: true, email: true}},
				},
			})
		: token
			? await prisma.guest.findUnique({
					where: {token},
					select: {
						token: true,
						rsvp: true,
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
					id: true,
					name: true,
					slug: true,
				},
			},
			eventConfig: {
				select: {
					titleColor: true,
					titleFont: true,
					titleFontSize: true,
					accentColor: true,
					accentFont: true,
					accentFontSize: true,
					textColor: true,
					textFont: true,
					textFontSize: true,
					btnColor: true,
					bgColor: true,
					showAttendance: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const recommendedFontNames = [
		'Poppins',
		'DM Sans',
		'Roboto',
		'Raleway',
		'Urbanist',
	]

	const recommendedFonts = await prisma.fontInfo.findMany({
		where: {family: {in: recommendedFontNames}},
	})

	if (
		process.env.NODE_ENV === 'production' &&
		subdomain !== event.client.slug
	) {
		throw redirect(getEventPublicUrl(event.id, event.client.slug))
	}

	return {
		id,
		user,
		event,
		locale,
		guest,
		apiKey: process.env.GOOGLE_MAPS_API_KEY,
		recommendedFonts,
	}
}

export async function action({request}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: RsvpSchema.transform(async (data, ctx) => {
			const guest = data.token
				? await prisma.guest.findFirst({
						where: {token: data.token, eventId: data.eventId},
						select: {
							id: true,
							token: true,
							contact: {select: {firstName: true}},
						},
					})
				: data.email
					? await prisma.guest.findFirst({
							where: {contact: {email: data.email}, eventId: data.eventId},
							select: {
								id: true,
								token: true,
								contact: {select: {firstName: true}},
							},
						})
					: null
			const event = await prisma.event.findUnique({
				where: {id: data.eventId},
				select: {
					id: true,
					title: true,
					client: {select: {id: true, slug: true}},
				},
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

	const rsvpSession = await rsvpStorage.getSession(
		request.headers.get('cookie'),
	)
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
		rsvpSession.set(rsvpKey, guest.id)

		await sendEmail({
			to: rest.email,
			subject: 'RSVP Confirmation',
			react: <RsvpEmail rsvp={rest.intent} event={event} token={guest.token} />,
		})

		return data({status: 'success', result: submission.value} as const, {
			status: 200,
			headers: combineHeaders(
				await createToastHeaders({
					status: 'success',
					title: 'Thank you for your RSVP',
					description:
						rest.intent === Rsvp.YES
							? "We can't wait to see you at the event!"
							: Rsvp.MAYBE
								? 'We hope to see you at the event'
								: "We're sorry you can't make it to the event",
				}),
				{
					'set-cookie': await rsvpStorage.commitSession(rsvpSession),
				},
			),
		})
	}

	const result = await prisma.contact.create({
		data: {
			firstName: rest.firstName,
			lastName: rest.lastName,
			email: rest.email,
			clientId: event?.client.id,
			guests: {
				create: {
					eventId: event.id,
					rsvp: rest.intent,
					channel: Channel.EMAIL,
				},
			},
		},
		select: {
			guests: {select: {id: true, token: true}},
		},
	})

	rsvpSession.set(rsvpKey, result.guests[0]?.id)
	await sendEmail({
		to: rest.email,
		subject: 'RSVP Confirmation',
		react: (
			<RsvpEmail
				rsvp={rest.intent}
				event={event}
				token={result.guests[0]?.token}
			/>
		),
	})

	return data({status: 'success', result: submission.value} as const, {
		status: 201,
		headers: combineHeaders(
			await createToastHeaders({
				status: 'success',
				title: 'Thank you for your RSVP',
				description:
					rest.intent === Rsvp.YES
						? "We can't wait to see you at the event!"
						: Rsvp.MAYBE
							? 'We hope to see you at the event'
							: "We're sorry you can't make it to the event",
			}),
			{
				'set-cookie': await rsvpStorage.commitSession(rsvpSession),
			},
		),
	})
}
export type EventConfigWithoutId = Omit<EventConfig, 'id' | 'eventId'>

export default function PublicEvent() {
	const {user, event, locale, apiKey, guest} = useLoaderData<typeof loader>()
	const [eventConfig, setEventConfig] = useState<EventConfigWithoutId | null>(
		event.eventConfig,
	)

	// ? Following exists purely for live preview, initial body bgColor set in root server side
	useEffect(() => {
		if (eventConfig) {
			const {bgColor} = eventConfig
			document.body.style.backgroundColor = bgColor
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [eventConfig?.bgColor])

	const rsvped = guest?.rsvp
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

	const isUserInOrg = user !== null && user.client.id === event.client.id

	const lowContrastStatusByField = {
		title: isLowContrast(
			eventConfig?.titleColor ?? '#ea560c',
			eventConfig?.bgColor ?? '#F5EDE5',
		),
		accent: isLowContrast(
			eventConfig?.accentColor ?? '#ea560c',
			eventConfig?.bgColor ?? '#F5EDE5',
		),
		text: isLowContrast(
			eventConfig?.textColor ?? '#000000',
			eventConfig?.bgColor ?? '#F5EDE5',
		),
	}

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
		if (actionData?.status === 'success') {
			setRsvpOpen(false)
		}
	}, [actionData])

	const [configFormOpen, setConfigFormOpen] = useState(false)

	return (
		<Sheet open={configFormOpen} onOpenChange={setConfigFormOpen}>
			<SheetContent
				className="sm:max-w-[400px] bg-white"
				overlay={false}
				forceMount={true}
			>
				<SheetHeader>
					<SheetTitle>Customise Event Page</SheetTitle>
				</SheetHeader>

				<EventConfigForm
					setOpen={setConfigFormOpen}
					previewEventConfig={setEventConfig}
				/>
				{Object.values(lowContrastStatusByField).some(Boolean) ? (
					<Alert variant="warning" className="mt-4">
						<Alert01Icon className="size-4" />
						<AlertTitle>Low contrast detected</AlertTitle>
						<AlertDescription>
							Low contrast has been detected in the following:{' '}
							{Object.entries(lowContrastStatusByField)
								.filter(([, status]) => status)
								.map(
									([fieldName]) =>
										fieldName[0].toUpperCase() + fieldName.slice(1) + ' color',
								)
								.join(', ')}
						</AlertDescription>
					</Alert>
				) : null}
			</SheetContent>
			<div className="w-full flex justify-center">
				<div className="max-w-screen-xl grow">
					<div className="grid grid-cols-1 md:grid-cols-2 place-content-center gap-10 w-full">
						<div className="flex flex-col gap-6">
							<div className="flex md:hidden items-center justify-between w-full">
								<H1
									style={
										eventConfig
											? {
													color: eventConfig.titleColor,
													fontFamily:
														eventConfig.titleFont !== 'default'
															? `'${eventConfig.titleFont.split('#')[0]}', ${eventConfig.titleFont.split('#')[1]}`
															: '',
												}
											: {}
									}
									className={cn(
										RelativeFontSizeValuesByType.title[
											(eventConfig?.titleFontSize ??
												'normal') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
								>
									{event.title}
								</H1>
								{isUserInOrg ? (
									<Button
										type="button"
										variant="ghost"
										onClick={() => setConfigFormOpen(true)}
									>
										<Settings02Icon
											className="w-[18px] h-auto aspect-square"
											style={eventConfig ? {color: eventConfig.textColor} : {}}
										/>
									</Button>
								) : null}
							</div>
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
							{event.description ? (
								<div>
									<h2
										className={cn(
											'font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3 text-base',
											RelativeFontSizeValuesByType.accent[
												(eventConfig?.accentFontSize ??
													'normal') as keyof RelativeFontSizeValues
											].toTailwindCn,
										)}
										style={
											eventConfig
												? {
														color: eventConfig.accentColor,
														fontFamily:
															eventConfig.accentFont !== 'default'
																? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
																: '',
													}
												: {}
										}
									>
										Description
									</h2>
									{/* TODO font size application not working on dangerously set html*/}
									<div
										className={cn(
											'prose prose-body lg:prose-xl [&>p]:leading-6',
											RelativeFontSizeValuesByType.text[
												(eventConfig?.textFontSize ??
													'normal') as keyof RelativeFontSizeValues
											].toTailwindCn,
										)}
										style={
											eventConfig
												? {
														color: eventConfig.textColor,
														fontFamily:
															eventConfig.textFont !== 'default'
																? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
																: '',
														fontSize:
															eventConfig.textFontSize === 'smaller'
																? '0.75rem !important'
																: eventConfig.textFontSize === 'larger'
																	? '1.25rem !important'
																	: '',
													}
												: {}
										}
										dangerouslySetInnerHTML={{
											__html: event.description,
										}}
									/>
								</div>
							) : null}
							<div>
								<h2
									className={cn(
										'text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3',
										RelativeFontSizeValuesByType.accent[
											(eventConfig?.accentFontSize ??
												'normal') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
									style={
										eventConfig
											? {
													color: eventConfig.accentColor,
													fontFamily:
														eventConfig.accentFont !== 'default'
															? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
															: '',
												}
											: {}
									}
								>
									Hosted by
								</h2>
								<p
									className={cn(
										'font-semibold',
										RelativeFontSizeValuesByType.text[
											(eventConfig?.textFontSize ??
												'normal') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
									style={
										eventConfig
											? {
													color: eventConfig.textColor,
													fontFamily:
														eventConfig.textFont !== 'default'
															? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
															: '',
												}
											: {}
									}
								>
									{event.client.name}
								</p>
							</div>
							{eventConfig && !eventConfig.showAttendance ? null : (
								<div>
									<div className="flex w-full items-center justify-between border-b border-secondary-200 pb-2 mb-3">
										<h2
											className={cn(
												'text-base font-semibold leading-7 text-primary',
												RelativeFontSizeValuesByType.accent[
													(eventConfig?.accentFontSize ??
														'normal') as keyof RelativeFontSizeValues
												].toTailwindCn,
											)}
											style={
												eventConfig
													? {
															color: eventConfig.accentColor,
															fontFamily:
																eventConfig.accentFont !== 'default'
																	? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
																	: '',
														}
													: {}
											}
										>
											{event.guests.length} Going
										</h2>
									</div>
									<div className="flex -gap-2">
										{event.guests.slice(0, 10).map((guest, index) => (
											<GuestAvatar
												contact={guest.contact}
												key={guest.id}
												index={index}
											/>
										))}
										{event.guests.length > 10 ? <span>...</span> : null}
									</div>
								</div>
							)}
						</div>
						<div className="flex flex-col gap-6">
							<div className="hidden md:flex items-center w-full justify-between">
								<H1
									style={
										eventConfig
											? {
													color: eventConfig.titleColor,
													fontFamily:
														eventConfig.titleFont !== 'default'
															? `'${eventConfig.titleFont.split('#')[0]}', ${eventConfig.titleFont.split('#')[1]}`
															: '',
												}
											: {}
									}
									className={cn(
										RelativeFontSizeValuesByType.title[
											(eventConfig?.titleFontSize ??
												'normal') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
								>
									{event.title}
								</H1>
								{isUserInOrg ? (
									<Button
										type="button"
										variant="ghost"
										onClick={() => setConfigFormOpen(true)}
									>
										<Settings02Icon
											className="w-[24px] h-auto aspect-square"
											style={eventConfig ? {color: eventConfig.textColor} : {}}
										/>
									</Button>
								) : null}
							</div>
							<div className="flex flex-col gap-6">
								<div className="flex items-center gap-3">
									<Calendar
										date={event.startDate}
										tz={event.timezone}
										color={eventConfig?.accentColor ?? undefined}
									/>
									<div
										className="flex flex-col justify-center"
										style={
											eventConfig
												? {
														color: eventConfig.textColor,
														fontFamily:
															eventConfig.textFont !== 'default'
																? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
																: '',
													}
												: {}
										}
									>
										<p
											className={cn(
												'text-base font-semibold',
												RelativeFontSizeValuesByType.text[
													(eventConfig?.textFontSize ??
														'normal') as keyof RelativeFontSizeValues
												].toTailwindCn,
											)}
										>
											{sameDay
												? formattedStartDate
												: `${formattedStartDate} - ${formattedEndDate}`}
										</p>
										<p
											className={cn(
												'text-base font-semibold',
												RelativeFontSizeValuesByType.text[
													(eventConfig?.textFontSize ??
														'normal') as keyof RelativeFontSizeValues
												].toTailwindCn,
											)}
										>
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
											className={cn('flex items-center gap-3', {
												'group-hover:opacity-75 transition-opacity':
													eventConfig?.textColor,
												'group-hover:text-primary transition-colors':
													!eventConfig?.textColor,
											})}
											to={mapLink}
										>
											<div
												className="flex items-center justify-center size-11 bg-white/50 border border-primary rounded-lg"
												style={{
													borderColor: eventConfig?.accentColor ?? '',
												}}
											>
												<PinLocation03Icon
													className="size-5 text-primary"
													variant="solid"
													style={{color: eventConfig?.accentColor ?? ''}}
												/>
											</div>
											<div
												className="flex flex-col"
												style={
													eventConfig
														? {
																color: `${eventConfig.textColor} !important`,
																fontFamily:
																	eventConfig.textFont !== 'default'
																		? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
																		: '',
															}
														: {}
												}
											>
												<div className="flex items-center gap-3  ">
													<span
														className={cn(
															'font-semibold text-base',
															RelativeFontSizeValuesByType.text[
																(eventConfig?.textFontSize ??
																	'normal') as keyof RelativeFontSizeValues
															].toTailwindCn,
														)}
													>
														{address}
													</span>
													<SquareArrowUpRightIcon className="size-5" />
												</div>
												<span
													className={cn(
														'font-semibold text-base',
														RelativeFontSizeValuesByType.text[
															(eventConfig?.textFontSize ??
																'normal') as keyof RelativeFontSizeValues
														].toTailwindCn,
													)}
												>
													{city}
												</span>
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
													<span className="group-hover:text-primary">
														{name}
													</span>
												</Link>
											))}
										</PopoverContent>
									</Popover>
								</div>
								{address ? (
									<div className="flex flex-col gap-3">
										<h2
											className={cn(
												'text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3',
												RelativeFontSizeValuesByType.accent[
													(eventConfig?.accentFontSize ??
														'normal') as keyof RelativeFontSizeValues
												].toTailwindCn,
											)}
											style={
												eventConfig
													? {
															color: eventConfig.accentColor,
															fontFamily:
																eventConfig.accentFont !== 'default'
																	? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
																	: '',
														}
													: {}
											}
										>
											Location
										</h2>
										<div
											className="flex flex-col"
											style={
												eventConfig
													? {
															color: eventConfig.textColor,
															fontFamily:
																eventConfig.textFont !== 'default'
																	? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
																	: '',
														}
													: {}
											}
										>
											<p
												className={cn(
													'text-base font-semibold',
													RelativeFontSizeValuesByType.text[
														(eventConfig?.textFontSize ??
															'normal') as keyof RelativeFontSizeValues
													].toTailwindCn,
												)}
											>
												{address}
											</p>
											<p
												className={cn(
													RelativeFontSizeValuesByType.text[
														(eventConfig?.textFontSize ??
															'normal') as keyof RelativeFontSizeValues
													].toTailwindCn,
												)}
											>
												{addressDetails}
											</p>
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
								<DialogTrigger
									className={buttonVariants({
										variant:
											rsvped === Rsvp.YES
												? 'success'
												: rsvped === Rsvp.NO
													? 'destructive'
													: 'primary',
									})}
									style={
										eventConfig
											? {
													fontFamily:
														eventConfig.textFont !== 'default'
															? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
															: '',
													backgroundColor: `${eventConfig.btnColor} !important`,
													color: `${isHighLuminance(eventConfig.btnColor) ? '#000000' : '#FFFFFF'} !important`,
												}
											: {}
									}
								>
									{rsvped === Rsvp.YES ? (
										<>
											GOING <CheckmarkCircle02Icon className="ml-2 size-4" />
										</>
									) : rsvped === Rsvp.NO ? (
										<>
											NOT GOING <CancelCircleIcon className="ml-2 size-4" />
										</>
									) : (
										<>RSVP</>
									)}
								</DialogTrigger>
								<DialogContent>
									<DialogHeader className="flex-row items-center gap-3">
										<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
											<Calendar03Icon
												className="size-6 text-primary-600"
												aria-hidden="true"
											/>
										</div>
										<DialogTitle className="!m-0">Are you going?</DialogTitle>
									</DialogHeader>
									<Form {...getFormProps(form)} method="POST">
										{fields.token.initialValue ? (
											<input
												{...getInputProps(fields.token, {type: 'hidden'})}
											/>
										) : null}
										<input
											{...getInputProps(fields.eventId, {type: 'hidden'})}
										/>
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
												className="bg-transparent !text-emerald-600 hover:!text-white hover:bg-emerald-600 border border-emerald-600 size-16 rounded-full outline-emerald-600"
											>
												<span className="sr-only">going</span>
												<Tick02Icon />
											</Button>
											<Button
												type="submit"
												name="intent"
												value={Rsvp.MAYBE}
												variant="default"
												className="size-16 rounded-full !text-gray-300 hover:!text-gray-900 outline-gray-300"
											>
												<span className="sr-only">maybe</span>
												<UserQuestion02Icon />
											</Button>
											<Button
												type="submit"
												name="intent"
												value={Rsvp.NO}
												variant="link"
												className="text-destructive hover:bg-destructive-600 hover:text-white size-16 rounded-full border border-destructive outline-destructive"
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
			</div>
		</Sheet>
	)
}
