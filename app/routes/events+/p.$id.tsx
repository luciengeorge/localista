import {invariantResponse} from '@epic-web/invariant'
import {Alert01Icon, Settings02Icon, UnavailableIcon} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {
	type LoaderFunctionArgs,
	type MetaFunction,
	redirect,
} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {isAfter} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useEffect, useState} from 'react'
import coverAssetUrl from '~/assets/images/cover.png?url'
import {EventTimeAndLocation} from '~/components/event_time_and_location'
import {GuestAvatar} from '~/components/guest_avatar'
import {H1} from '~/components/h1'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getUser} from '~/utils/auth.server'
import {isLowContrast} from '~/utils/colors'
import {RSVP_KEY, rsvpStorage} from '~/utils/cookies/rsvp.server'
import {prisma} from '~/utils/db.server'
import {cn, getEventPublicUrl, getLocaleFromRequest} from '~/utils/misc'
import EventConfigForm from './__event_config_form'
import {RsvpForm, action} from './__rsvp_form'

export {action}

interface RelativeFontSizeValue {
	toTailwindCn: string
	toPX: number
}

export interface RelativeFontSizeValues {
	smaller: RelativeFontSizeValue
	normal: RelativeFontSizeValue
	larger: RelativeFontSizeValue
}

export const EVENT_PUBLIC_PATH_REGEX = /^\/events\/p\/(?<eventId>\w+)\/?$/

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

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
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
			content: `${data?.event.client.slug ? `https://${data.event.client.slug}.localista.ai` : 'https://app.localista.ai'}/events/p/${data?.event.id}`,
		},
		{
			name: 'og:image',
			property: 'og:image',
			content: data?.event.image?.variants[0]?.url || coverAssetUrl,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const eventId = params.id
	const user = await getUser(request)
	const locale = getLocaleFromRequest(request)
	const url = new URL(request.url)
	const subdomain = url.hostname.split('.')[0]
	const token = url.searchParams.get('token')
	invariantResponse(eventId, 'Invalid event ID', {status: 400})

	const rsvpSession = await rsvpStorage.getSession(
		request.headers.get('cookie'),
	)
	const rsvpedId = rsvpSession.get(RSVP_KEY) as string | undefined
	const guest = rsvpedId
		? await prisma.guest.findUnique({
				where: {id: rsvpedId, eventId},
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
		where: {id: eventId, ...(user ? {} : {draft: false})},
		select: {
			id: true,
			title: true,
			startDate: true,
			capacity: true,
			endDate: true,
			timezone: true,
			description: true,
			externalLandingPageUrl: true,
			externalRsvpUrl: true,
			cancelledAt: true,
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
			_count: {
				select: {
					guests: {
						where: {
							rsvpedAt: {
								not: null,
							},
						},
					},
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
		throw redirect(
			getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
				externalUrl: event.externalLandingPageUrl,
			}),
		)
	}

	return {
		id: eventId,
		user,
		event,
		locale,
		guest,
		rsvpedGuests: event._count.guests,
		apiKey: process.env.GOOGLE_MAPS_API_KEY,
		rsvped: !!rsvpedId,
		recommendedFonts,
	}
}

export type PreviewEventConfig = {
	titleColor: string
	titleFont: string
	titleFontSize: string
	accentColor: string
	accentFont: string
	accentFontSize: string
	textColor: string
	textFont: string
	textFontSize: string
	btnColor: string
	bgColor: string
	showAttendance: boolean
}

export default function PublicEvent() {
	const {user, event, rsvpedGuests, rsvped} = useLoaderData<typeof loader>()
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)

	useEffect(() => {
		if (previewEventConfig) {
			setEventConfig(previewEventConfig)
		}
	}, [previewEventConfig])

	const now = toZonedTime(new Date(), event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const past = isAfter(now, endDate)

	const bgColor = eventConfig?.bgColor
	useEffect(() => {
		if (bgColor) document.body.style.backgroundColor = bgColor
	}, [bgColor])

	const [imageLoaded, setImageLoaded] = useState(false)

	const isUserInOrg = user !== null && user.client.id === event.client.id

	const lowContrastStatusByField = {
		title: isLowContrast(
			eventConfig?.titleColor ?? '#ea560c',
			eventConfig?.bgColor ?? '#ffffff',
		),
		accent: isLowContrast(
			eventConfig?.accentColor ?? '#ea560c',
			eventConfig?.bgColor ?? '#ffffff',
		),
		text: isLowContrast(
			eventConfig?.textColor ?? '#000000',
			eventConfig?.bgColor ?? '#ffffff',
		),
	}

	const [configFormOpen, setConfigFormOpen] = useState(false)

	return (
		<Sheet open={configFormOpen} onOpenChange={setConfigFormOpen}>
			<SheetContent
				className="sm:max-w-[400px] bg-white"
				overlay={false}
				forceMount
			>
				<SheetHeader>
					<SheetTitle>Customise Your Event Page</SheetTitle>
				</SheetHeader>

				<EventConfigForm
					setOpen={setConfigFormOpen}
					setPreviewEventConfig={setPreviewEventConfig}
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
												'larger') as keyof RelativeFontSizeValues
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
							{event.cancelledAt ? (
								<Button variant="secondary" disabled type="button">
									Event cancelled <UnavailableIcon />
								</Button>
							) : past ? null : !rsvped &&
							  event.capacity &&
							  rsvpedGuests >= event.capacity ? (
								<Button variant="primary" disabled>
									Event Sold Out
								</Button>
							) : event.externalRsvpUrl ? (
								<Link
									to={event.externalRsvpUrl}
									target="_blank"
									className={buttonVariants()}
								>
									RSVP
								</Link>
							) : (
								<RsvpForm eventConfig={eventConfig} />
							)}
							<EventTimeAndLocation className="flex-col flex gap-6 md:hidden" />
							<div>
								<h2
									className={cn(
										'text-base font-semibold leading-7 text-primary mb-3 border-b',
										RelativeFontSizeValuesByType.accent[
											(eventConfig?.accentFontSize ??
												'larger') as keyof RelativeFontSizeValues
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
									<div className="flex w-full items-center justify-between mb-3">
										<h2
											className={cn(
												'text-base font-semibold leading-7 text-primary border-b w-full',
												RelativeFontSizeValuesByType.accent[
													(eventConfig?.accentFontSize ??
														'larger') as keyof RelativeFontSizeValues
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
							{event.description ? (
								<div>
									<h2
										className={cn(
											'font-semibold leading-7 text-primary mb-3 text-base border-b',
											RelativeFontSizeValuesByType.accent[
												(eventConfig?.accentFontSize ??
													'larger') as keyof RelativeFontSizeValues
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
									{/* TODO: font size application not working on dangerously set html*/}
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
												'larger') as keyof RelativeFontSizeValues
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
							<EventTimeAndLocation className="flex-col gap-6 hidden md:flex" />
						</div>
					</div>
				</div>
			</div>
		</Sheet>
	)
}
