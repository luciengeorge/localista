import coverAssetUrl from '@/assets/images/cover.png?url'
import {EventDetails} from '@/components/events/details'
import {PaymentDialog} from '@/components/events/payment-dialog'
import ArticleContainer from '@/components/ui/article-container'
import {useLogPathView} from '@/hooks/analytics/openpanel/use-log-path-view'
import {getUser} from '@/utils/auth/auth.server'
import {sendWaitlistAutomatedEmail} from '@/utils/communication/emails/helpers.server'
import {registrationStorage} from '@/utils/cookies/registration.server'
import {prisma} from '@/utils/data/db.server'
import {getEventPublicUrl} from '@/utils/events/events'
import {
	StripePaymentIntentMetadataSchema,
	StripePaymentIntentStatusSchema,
} from '@/utils/stripe/schemas'
import {stripeWithAccount} from '@/utils/stripe/stripe.server'
import {getLocaleFromRequest} from '@/utils/web-http/request.server'
import {invariantResponse} from '@epic-web/invariant'
import {Channel, Rsvp, TemplateType, type EventConfig} from '@prisma/client'
import {captureException} from '@sentry/react-router'
import confetti from 'canvas-confetti'
import {convert} from 'html-to-text'
import {useEffect, useState} from 'react'
import {redirect, useSearchParams} from 'react-router'
import type Stripe from 'stripe'
import {type Route} from './+types/index'

export const EVENT_PUBLIC_PATH_REGEX = /^\/events\/p\/(?<eventId>\w+)(\/.*)?$/

export const meta: Route.MetaFunction = ({matches, data}) => {
	const filteredParentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				![
					'og:title',
					'og:description',
					'description',
					'og:site_name',
					'og:image',
					'og:image:secure_url',
					'og:url',
					'og:logo',
				].includes(meta.name as string),
		)

	const eventImageUrl = data?.event.image?.variants[0]?.url
	const resizedImageUrl = eventImageUrl
		? eventImageUrl.replace('/public', '/w=1200,h=630,fit=pad')
		: coverAssetUrl

	const eventLogoUrl = data?.event.logo?.variants[0]?.url
	const logoUrl = eventLogoUrl
		? eventLogoUrl.replace('/public', '/w=1200,h=630,fit=pad')
		: 'https://framerusercontent.com/images/5bKHtW5FXcXAnTyK4t0xomsbNGs.png?scale-down-to=256'

	const descriptionText = convert(
		data?.event.description ||
			'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
	)
		.replace(/\n{2,}/g, '\n')
		.trim()

	return [
		...filteredParentMeta,
		{
			title: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:site_name',
			property: 'og:site_name',
			content: 'Localista',
		},
		{name: 'og:logo', property: 'og:logo', content: logoUrl},
		{
			name: 'description',
			property: 'description',
			content: descriptionText,
		},
		{
			name: 'og:description',
			property: 'og:description',
			content: descriptionText,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${data?.event.client.slug ? `https://${data.event.client.slug}.localista.ai` : 'https://app.localista.ai'}/events/p/${data?.event.id}`,
		},
		{
			name: 'og:image',
			property: 'og:image',
			itemProp: 'image',
			content: resizedImageUrl,
		},
		{
			name: 'og:image:secure_url',
			property: 'og:image:secure_url',
			content: resizedImageUrl,
		},
	]
}

async function getGuest({
	guestId,
	token,
}: {
	guestId: any
	token: string | null
}) {
	return guestId || token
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
}

async function getEvent({id, user}: {id: string; user: any}) {
	return prisma.event.findUnique({
		where: {id, ...(user ? {} : {draft: false, cancelledAt: null})},
		select: {
			id: true,
			title: true,
			description: true,
			draft: true,
			waitlistEnabledAt: true,
			startDate: true,
			endDate: true,
			timezone: true,
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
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
			client: {
				select: {
					id: true,
					slug: true,
					stripeAccount: {
						select: {
							stripeId: true,
						},
					},
					defaultEmailAccount: {
						select: {
							accountId: true,
							email: true,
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
			_count: {
				select: {
					guests: true,
				},
			},
		},
	})
}

async function getDefferedEvent({id, user}: {id: string; user: any}) {
	return prisma.event.findUnique({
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
			placeholderImageNumber: true,
			externalRsvpUrl: true,
			draft: true,
			type: true,
			cancelledAt: true,
			waitlistEnabledAt: true,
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
					email: true,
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
					defaultEmailAccount: {
						select: {
							id: true,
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
					stripeAccount: {
						select: {
							stripeId: true,
						},
					},
				},
			},
			eventConfig: {
				select: {
					font: true,
					titleColor: true,
					accentColor: true,
					textColor: true,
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
}

async function getDeferredGuests(eventId: string) {
	return (
		await prisma.guest.findMany({
			where: {
				eventId,
			},
			select: {
				id: true,
				contact: {
					select: {
						firstName: true,
						lastName: true,
					},
				},
			},
		})
	).map(guest => ({
		id: guest.id,
		firstName: guest.contact.firstName,
		lastName: guest.contact.lastName,
	}))
}

export type PreviewEventConfig = {
	font: string
	titleColor: string
	accentColor: string
	textColor: string
	btnColor: string
	bgColor: string
	showAttendance: boolean
	showLocation: boolean
}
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

export async function loader({request, params}: Route.LoaderArgs) {
	const startTime = Date.now()
	const id = params.id
	const {user} = await getUser(request)
	const locale = getLocaleFromRequest(request)

	const url = new URL(request.url)
	const searchParams = url.searchParams
	const subdomain = url.hostname.split('.')[0]

	const sessionId = searchParams.get('session_id')
	const token = searchParams.get('token')

	invariantResponse(id, 'Invalid event ID', {status: 400})

	const registrationSession = await registrationStorage.getSession(
		request.headers.get('cookie'),
	)
	const guestId = registrationSession.get(id)
	const registered = !!guestId

	const [guest, event] = await Promise.all([
		getGuest({guestId, token}),
		getEvent({id, user}),
	])
	invariantResponse(event, 'Event not found', {status: 404})

	const isEventAdmin = event.client.id === user?.client.id

	if (event.draft && !isEventAdmin) throw new Response(null, {status: 404})

	const stripeAccountId = event.client.stripeAccount?.stripeId
	const session =
		sessionId && stripeAccountId
			? await stripeWithAccount(stripeAccountId).checkout.sessions.retrieve(
					sessionId,
					{expand: ['payment_intent']},
				)
			: null
	const paymentIntent = session?.payment_intent as
		| Stripe.PaymentIntent
		| null
		| undefined

	const paymentSuccessful =
		paymentIntent?.status === StripePaymentIntentStatusSchema.Values.succeeded
	if (session && paymentSuccessful) {
		const paymentMetadata = StripePaymentIntentMetadataSchema.safeParse(
			paymentIntent.metadata,
		)
		if (paymentMetadata.success) {
			const {paymentId} = paymentMetadata.data
			const payment = await prisma.payment.findUnique({
				where: {id: paymentId},
				select: {
					guest: {
						select: {
							id: true,
							token: true,
							contact: {
								select: {
									email: true,
									firstName: true,
									lastName: true,
									contactCustomFields: {
										select: {
											data: true,
											customField: {
												select: {
													id: true,
													name: true,
													datatype: true,
													defaultData: true,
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

			const template = await prisma.template.findFirst({
				where: {
					eventId: event.id,
					type: event.waitlistEnabledAt
						? TemplateType.WAITLIST
						: TemplateType.CONFIRMATION,
					channel: Channel.EMAIL,
				},
				select: {
					id: true,
					body: true,
					rawBody: true,
					subject: true,
					previewText: true,
					type: true,
					emailAccount: {
						select: {
							id: true,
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
			})
			if (template && payment && guest?.id) {
				const {
					response,
					rawBody,
					renderedHtml,
					subject,
					previewText,
					communicationId,
				} = await sendWaitlistAutomatedEmail({
					template,
					event,
					guest: payment.guest,
				})

				if (response && 'error' in response) {
					captureException(response.error)
				} else if (response && 'messageId' in response) {
					await prisma.communication.update({
						where: {id: communicationId},
						data: {
							messageId: response.messageId,
							body: renderedHtml,
							rawBody,
							subject,
							previewText,
						},
					})
				}
			}
		}
		throw redirect(
			getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
				token: token ?? undefined,
				searchParams: new URLSearchParams({
					success: paymentSuccessful.toString(),
				}),
			}),
		)
	}

	if (
		process.env.NODE_ENV === 'production' &&
		subdomain !== event.client.slug
	) {
		throw redirect(
			getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
			}),
		)
	}

	const endTime = Date.now()
	console.log(`Event loader for ${id} took ${endTime - startTime}ms`)
	return {
		id,
		user,
		deferredGuests: getDeferredGuests(event.id),
		defferedEvent: getDefferedEvent({id, user}),
		registered,
		isEventAdmin,
		event,
		locale,
		googleMapsAPIKey: process.env.GOOGLE_MAPS_EMBED_CLIENT_API_KEY,
		paymentSuccessful: searchParams.get('success') === 'true',
	}
}

export default function PublicEvent({loaderData}: Route.ComponentProps) {
	useLogPathView()
	const {registered, googleMapsAPIKey, paymentSuccessful} = loaderData

	const [event, setEvent] = useState<Awaited<
		typeof loaderData.defferedEvent
	> | null>(null)
	const [guests, setGuests] = useState<Awaited<
		typeof loaderData.deferredGuests
	> | null>(null)

	useEffect(() => {
		loaderData.defferedEvent.then(setEvent)
	}, [loaderData.defferedEvent])
	useEffect(() => {
		loaderData.deferredGuests.then(setGuests)
	}, [loaderData.deferredGuests])

	const eventLogoAdded = !!event?.logo
	const eventLogoUrl = event?.logo?.variants[0]?.url
	const eventConfig = event?.eventConfig
	const bgColor = eventConfig?.bgColor
	const [searchParams] = useSearchParams()
	const paymentDone = searchParams.get('success')

	useEffect(() => {
		if (bgColor) document.body.style.backgroundColor = bgColor
	}, [bgColor])

	useEffect(() => {
		if (paymentSuccessful) {
			confetti({
				particleCount: 200,
				origin: {
					x: 0.5,
					y: 0.5,
				},
				spread: 90,
			})
		}
	}, [paymentSuccessful])

	return (
		<>
			{paymentDone !== null ? (
				<PaymentDialog isPaymentSuccessful={paymentSuccessful} />
			) : null}
			<ArticleContainer size="lg">
				{event && guests ? (
					<EventDetails
						event={event}
						guests={guests}
						eventConfig={eventConfig}
						registered={registered}
						eventLogoAdded={eventLogoAdded}
						eventLogoUrl={eventLogoUrl}
						googleMapsAPIKey={googleMapsAPIKey}
					/>
				) : null}
			</ArticleContainer>
		</>
	)
}
