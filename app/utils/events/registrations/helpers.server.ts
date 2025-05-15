import {registrationStorage} from '@/utils/cookies/registration.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {stripe, stripeWithAccount} from '@/utils/stripe/stripe.server'
import {type Submission} from '@conform-to/react'
import {RegionEU, RegionUS, TrackClient} from 'customerio-node'
import {data, redirect, type Session} from 'react-router'
import {
	type Client,
	CustomerIoRegion,
	ReviewStatus,
	Rsvp,
} from '~/prisma/client'
import {getEventPublicUrl} from '../events'

export type FlexibleSubmission = Submission<Record<string, unknown>>

export function generateToastDescription({
	rsvp,
	waitlistEnabled,
	reviewStatus,
}: {
	rsvp: Rsvp
	waitlistEnabled: boolean
	reviewStatus: ReviewStatus
}) {
	if (rsvp === Rsvp.NO) {
		return "We're you can't make it"
	}
	if (waitlistEnabled && reviewStatus === ReviewStatus.PENDING) {
		return 'You are on the waitlist for this event'
	}
	if (waitlistEnabled && reviewStatus === ReviewStatus.REJECTED) {
		return "We're sorry, but you were not approved for this event"
	}
	if (rsvp === Rsvp.YES) {
		return "We can't wait to see you at the event!"
	}
	return 'We hope to see you at the event'
}

export function trackRegistrationWithCustomerIo({
	client,
	email,
	firstName,
	lastName,
	guestId,
	eventId,
	eventName,
	rsvp,
}: {
	client: Pick<
		Client,
		| 'customerIoApiKey'
		| 'customerIoSiteId'
		| 'customerIoRegion'
		| 'customerIoEnabled'
	>
	email: string | undefined
	firstName: string
	lastName: string
	guestId: string
	eventId: string
	eventName: string
	rsvp: Rsvp
}) {
	const cio =
		client.customerIoApiKey &&
		client.customerIoSiteId &&
		client.customerIoRegion &&
		client.customerIoEnabled
			? new TrackClient(client.customerIoSiteId, client.customerIoApiKey, {
					region:
						client.customerIoRegion === CustomerIoRegion.EU
							? RegionEU
							: RegionUS,
				})
			: null
	if (!cio) return

	cio
		.identify(guestId, {
			email,
			first_name: firstName,
			last_name: lastName,
		})
		.then(() => {
			cio?.track(guestId, {
				name: 'rsvp',
				data: {
					event_id: eventId,
					event_name: eventName,
					rsvp,
				},
			})
		})
}

export async function redirectToCheckoutSession({
	ticketCurrency,
	ticketPriceCents,
	eventId,
	clientId,
	eventTitle,
	clientSlug,
	externalUrl,
	guestId,
	contactId,
	guestEmail,
	stripeAccountId,
	submission,
	registrationSession,
}: {
	ticketCurrency: string
	ticketPriceCents: number
	eventId: string
	clientId: string
	eventTitle: string
	clientSlug: string
	externalUrl: string | null
	guestId: string
	contactId: string
	guestEmail: string | undefined
	stripeAccountId: string
	submission: FlexibleSubmission
	registrationSession: Session
}) {
	const stripeClient = stripeWithAccount(stripeAccountId)
	const contact = await prisma.contact.findUniqueOrThrow({
		where: {
			id: contactId,
		},
		select: {
			id: true,
			stripeCustomerId: true,
		},
	})

	const customer = contact.stripeCustomerId
		? await stripeClient.customers.retrieve(contact.stripeCustomerId)
		: await stripeClient.customers.create({
				email: guestEmail,
				metadata: {
					contactId,
				},
			})
	const payment = await prisma.payment.create({
		data: {
			guestId,
			eventId,
			expectedAmountCents: ticketPriceCents,
			expectedAmountCurrency: ticketCurrency,
			status: 'pending',
		},
		select: {
			id: true,
		},
	})
	if (!contact.stripeCustomerId) {
		await prisma.contact.update({
			where: {
				id: contactId,
			},
			data: {
				stripeCustomerId: customer.id,
			},
		})
	}
	const checkoutSession = await stripe.checkout.sessions.create(
		{
			line_items: [
				{
					price_data: {
						currency: ticketCurrency,
						product_data: {
							name: `Ticket for ${eventTitle}`,
						},
						unit_amount: ticketPriceCents,
					},
					quantity: 1,
				},
			],
			mode: 'payment',
			client_reference_id: clientId,
			payment_intent_data: {
				metadata: {
					paymentId: payment.id,
				},
			},
			success_url: `${getEventPublicUrl({
				eventId,
				clientSlug,
				externalUrl,
				includeSessionId: true,
			})}`,
			cancel_url: `${getEventPublicUrl({
				eventId,
				clientSlug,
				externalUrl,
				includeSessionId: true,
			})}`,
			metadata: {
				eventId,
				guestId,
				contactId,
			},
		},
		{
			stripeAccount: stripeAccountId!,
		},
	)
	if (checkoutSession.url) {
		throw redirect(checkoutSession.url, {
			headers: {
				'Set-cookie':
					await registrationStorage.commitSession(registrationSession),
			},
		})
	} else {
		throw data(
			{
				status: 'error',
				result: submission.reply({
					formErrors: [
						"Something went wrong. We couldn't process your payment",
					],
				}),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'error',
					title: 'Something went wrong',
					description: "We couldn't process your payment",
				}),
			},
		)
	}
}
