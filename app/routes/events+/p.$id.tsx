import {invariantResponse} from '@epic-web/invariant'
import {Alert01Icon} from '@hugeicons/react'
import {type EventConfig, Rsvp} from '@prisma/client'
import {
	type LoaderFunctionArgs,
	type MetaFunction,
	redirect,
} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {convert} from 'html-to-text'
import {useEffect, useState} from 'react'
import coverAssetUrl from '~/assets/images/cover.png?url'
import {EventDetails} from '~/components/event_details'
import {Logo} from '~/components/icons/logo'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getUser} from '~/utils/auth.server'
import {isLowContrast} from '~/utils/colors'
import {rsvpKey, rsvpStorage} from '~/utils/cookies/rsvp.server'
import {prisma} from '~/utils/db.server'
import {getEventPublicUrl, getLocaleFromRequest} from '~/utils/misc'
import EventConfigForm from './__event_config_form'
import {action} from './__rsvp_form'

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
export type EventConfigWithoutId = Omit<EventConfig, 'id' | 'eventId'>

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
			capacity: true,
			endDate: true,
			timezone: true,
			description: true,
			externalLandingPageUrl: true,
			externalRsvpUrl: true,
			draft: true,
			cancelledAt: true,
			user: {
				select: {
					firstName: true,
					lastName: true,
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
					id: true,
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
		throw redirect(
			getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
				externalUrl: event.externalLandingPageUrl,
			}),
		)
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

export default function PublicEvent() {
	const {user, event} = useLoaderData<typeof loader>()
	const [eventConfig, setEventConfig] = useState<EventConfigWithoutId | null>(
		event.eventConfig,
	)

	const bgColor = eventConfig?.bgColor
	useEffect(() => {
		if (bgColor) document.body.style.backgroundColor = bgColor
	}, [bgColor])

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
			<SheetContent className="sm:max-w-lg bg-white" overlay={false} forceMount>
				<SheetHeader>
					<SheetTitle>Customise Your Event Page</SheetTitle>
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
			<div className="w-full flex justify-center relative">
				<Link to="https://www.localista.ai" target="_blank">
					<span className="sr-only">Localista</span>
					<Logo className="hidden md:block fixed top-6 left-6" />
				</Link>
				<div className="max-w-screen-xl grow">
					<div className="grid grid-cols-1 md:grid-cols-5 xl:grid-cols-12 place-content-center w-full">
						<div className="col-span-1 md:col-span-3 md:col-start-2 xl:col-span-6 xl:col-start-4 border rounded-xl p-6 bg-accent">
							<EventDetails event={event} />
						</div>
					</div>
				</div>
			</div>
		</Sheet>
	)
}
