import {invariantResponse} from '@epic-web/invariant'
import {type EventConfig, Rsvp} from '@prisma/client'
import {
	type LoaderFunctionArgs,
	type MetaFunction,
	redirect,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {convert} from 'html-to-text'
import {useEffect, useState} from 'react'
import coverAssetUrl from '~/assets/images/cover.png?url'
import {EventDetails} from '~/components/events/details/details'
import ArticleContainer from '~/components/ui/article-container'
import {useLogPathView} from '~/hooks/analytics/openpanel/use-log-path-view'
import {getUser} from '~/utils/auth/auth.server'
import {registrationStorage} from '~/utils/cookies/registration.server'
import {prisma} from '~/utils/data/db.server'
import {getEventPublicUrl} from '~/utils/events/events'
import {getLocaleFromRequest} from '~/utils/web-http/request.server'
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

	const eventImageUrl = data?.event.image?.variants[0]?.url
	const resizedImageUrl = eventImageUrl
		? eventImageUrl.replace('/public', '/w=1200,h=630,fit=pad')
		: coverAssetUrl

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
			)
				.replace(/\n{2,}/g, '\n')
				.trim(),
		},
		{
			name: 'og:description',
			property: 'og:description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			)
				.replace(/\n{2,}/g, '\n')
				.trim(),
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${data?.event.client.slug ? `https://${data.event.client.slug}.localista.ai` : 'https://app.localista.ai'}/events/p/${data?.event.id}`,
		},
		{
			name: 'og:image',
			property: 'og:image',
			content: resizedImageUrl,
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

	const registrationSession = await registrationStorage.getSession(
		request.headers.get('cookie'),
	)
	const guestId = registrationSession.get(id)
	const guest =
		guestId || token
			? await prisma.guest.findUnique({
					where: {
						...(guestId ? {id: guestId} : {token: token!}),
					},
					select: {
						id: true,
						rsvp: true,
						rsvpedAt: true,
					},
				})
			: null
	const registered = Boolean(
		guest?.id && guest.rsvp !== Rsvp.PENDING && guest.rsvpedAt,
	)

	const event = await prisma.event.findUnique({
		where: {id, ...(user ? {} : {draft: false, cancelledAt: null})},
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
			type: true,
			cancelledAt: true,
			logo: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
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
					showLocation: true,
				},
			},
			form: {
				select: {
					id: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})
	const isEventAdmin = event.client.id === user?.client.id
	const eventLogoAdded = !!event?.logo
	const eventLogoUrl = event?.logo?.variants[0].url
	if (event.draft && !isEventAdmin) throw new Response(null, {status: 404})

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
		registered,
		isEventAdmin,
		event,
		locale,
		googleMapsAPIKey: process.env.GOOGLE_MAPS_API_KEY,
		recommendedFonts,
		eventLogoAdded,
		eventLogoUrl,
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
	showLocation: boolean
}

export default function PublicEvent() {
	const {
		event,
		isEventAdmin,
		recommendedFonts,
		registered,
		eventLogoAdded,
		eventLogoUrl,
		googleMapsAPIKey,
	} = useLoaderData<typeof loader>()
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)
	const bgColor = eventConfig?.bgColor
	const [configFormOpen, setConfigFormOpen] = useState(false)
	useLogPathView()

	useEffect(() => {
		if (previewEventConfig) {
			setEventConfig(previewEventConfig)
		}
	}, [previewEventConfig])

	useEffect(() => {
		if (bgColor) document.body.style.backgroundColor = bgColor
	}, [bgColor])

	return (
		<>
			<EventConfigForm
				event={event}
				recommendedFonts={recommendedFonts}
				setPreviewEventConfig={setPreviewEventConfig}
				open={configFormOpen}
				setOpen={setConfigFormOpen}
				custom
			/>
			<ArticleContainer size="lg">
				<EventDetails
					event={event}
					eventConfig={eventConfig}
					setConfigFormOpen={setConfigFormOpen}
					isEventAdmin={isEventAdmin}
					registered={registered}
					eventLogoAdded={eventLogoAdded}
					eventLogoUrl={eventLogoUrl}
					googleMapsAPIKey={googleMapsAPIKey}
				/>
			</ArticleContainer>
		</>
	)
}
