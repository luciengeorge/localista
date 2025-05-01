import {logger} from '@trigger.dev/sdk/v3'
import {data} from 'react-router'
import type Stripe from 'stripe'
import {prisma} from '~/utils/data/db.server'
import {stripe} from '~/utils/stripe/stripe.server'
import {
	StripeAccountMetadataSchema,
	StripePaymentIntentMetadataSchema,
} from './schemas'

export async function verifyStripeSignature(request: Request, secret: string) {
	const headers = request.headers
	const signatureHeader = headers.get('stripe-signature')
	if (!signatureHeader) {
		throw data({status: 'error', error: 'Invalid request.'} as const, {
			status: 400,
		})
	}

	try {
		const body = await request.text()
		return stripe.webhooks.constructEvent(body, signatureHeader, secret)
	} catch (err) {
		throw data({status: 'error', error: 'Invalid request.'} as const, {
			status: 400,
		})
	}
}

async function handleNewPayment(
	session: Stripe.Response<Stripe.Checkout.Session>,
	stripeClient: Stripe,
) {
	if (!session.payment_intent) {
		throw new Error('Payment intent ID is required')
	}
	const paymentIntent =
		typeof session.payment_intent === 'string'
			? await stripeClient.paymentIntents.retrieve(session.payment_intent)
			: session.payment_intent
	const paymentMetadata = StripePaymentIntentMetadataSchema.safeParse(
		paymentIntent.metadata,
	)
	if (!paymentMetadata.success) {
		throw new Error('Invalid metadata', {cause: paymentMetadata.error})
	}
	await prisma.$transaction(async tx => {
		if (!session.client_reference_id) {
			throw new Error('Client reference ID is required')
		}

		const client = await tx.client.findUniqueOrThrow({
			where: {
				id: session.client_reference_id,
			},
			select: {
				id: true,
				stripeCustomerId: true,
			},
		})

		if (!client.stripeCustomerId && session.customer) {
			await tx.client.update({
				where: {
					id: client.id,
				},
				data: {
					stripeCustomerId:
						typeof session.customer === 'string'
							? session.customer
							: session.customer.id,
				},
			})
		}

		await prisma.payment.update({
			where: {
				id: paymentMetadata.data.paymentId,
			},
			data: {
				stripeId: paymentIntent.id,
				status: paymentIntent.status,
				amountCents: paymentIntent.amount,
				amountCurrency: paymentIntent.currency,
			},
		})
	})
}

async function handleNewSubscription(
	session: Stripe.Response<Stripe.Checkout.Session>,
	stripeClient: Stripe,
) {
	if (!session.subscription) {
		throw new Error('Subscription ID is required')
	}

	const subscription =
		typeof session.subscription === 'string'
			? await stripeClient.subscriptions.retrieve(session.subscription)
			: session.subscription
	await prisma.$transaction(async tx => {
		const stripeCustomerId =
			typeof session.customer === 'string'
				? session.customer
				: session.customer?.id

		const client = await tx.client.findUniqueOrThrow({
			where: {
				stripeCustomerId: stripeCustomerId,
			},
			select: {
				id: true,
				stripeCustomerId: true,
			},
		})
		const customerId =
			typeof session.customer === 'string'
				? session.customer
				: session.customer?.id
		if (!customerId) {
			throw new Error('Customer ID is required')
		}
		if (!client.stripeCustomerId || client.stripeCustomerId !== customerId) {
			await tx.client.update({
				where: {
					id: client.id,
				},
				data: {
					stripeCustomerId: customerId,
				},
			})
		}
		for (const lineItem of session.line_items?.data ?? []) {
			if (!lineItem.price) {
				continue
			}
			const price = await stripeClient.prices.retrieve(lineItem.price.id)
			if (!price.recurring) {
				logger.error('Subscription is not recurring', {priceId: price.id})
				continue
			}

			const data = {
				status: subscription.status,
				startDate: new Date(subscription.current_period_start * 1_000),
				endDate: new Date(subscription.current_period_end * 1_000),
				priceId: price.id,
				interval: price.recurring?.interval,
			}
			await tx.subscription.upsert({
				where: {
					stripeId: subscription.id,
					clientId: client.id,
				},
				create: {
					clientId: client.id,
					stripeId: subscription.id,
					...data,
				},
				update: data,
			})
		}
	})
}

export async function handleCheckoutSessionCompleted(
	event: Stripe.CheckoutSessionCompletedEvent,
	stripeClient: Stripe,
) {
	const sessionId = event.data.object.id
	const session = await stripeClient.checkout.sessions.retrieve(sessionId, {
		expand: ['line_items', 'subscription', 'payment_intent'],
	})
	const mode = session.mode
	switch (mode) {
		case 'subscription':
			await handleNewSubscription(session, stripeClient)
			break
		case 'payment':
			await handleNewPayment(session, stripeClient)
			break
		case 'setup':
			throw new Error('Setup mode not supported')
		default:
			mode satisfies never
			throw new Error('Invalid mode')
	}
}

export async function handleInvoicePaid(
	event: Stripe.InvoicePaidEvent,
	stripeClient: Stripe,
) {
	const invoice = event.data.object
	if (!invoice.customer) {
		throw new Error('Invoice is missing customer')
	}

	const customerId =
		typeof invoice.customer === 'string'
			? invoice.customer
			: invoice.customer.id

	if (invoice.subscription) {
		const subscription = await stripeClient.subscriptions.retrieve(
			typeof invoice.subscription === 'string'
				? invoice.subscription
				: invoice.subscription.id,
			{expand: ['items.data.price']},
		)

		const price = subscription.items.data[0]?.price

		const client = await prisma.client.findFirst({
			where: {
				stripeCustomerId: customerId,
			},
			select: {
				id: true,
			},
		})

		if (!client || !price) {
			throw new Error('Client or price not found')
		}

		const data = {
			status: subscription.status,
			priceId: price.id,
			startDate: new Date(subscription.current_period_start * 1000),
			endDate: new Date(subscription.current_period_end * 1000),
			interval: price.recurring?.interval,
			trialStart: subscription.trial_start
				? new Date(subscription.trial_start * 1000)
				: null,
			trialEnd: subscription.trial_end
				? new Date(subscription.trial_end * 1000)
				: null,
		}

		await prisma.subscription.upsert({
			where: {
				stripeId: subscription.id,
				clientId: client.id,
			},
			create: {
				...data,
				stripeId: subscription.id,
				clientId: client.id,
			},
			update: data,
		})
	}
}

export async function handleInvoicePaymentFailed(
	event: Stripe.InvoicePaymentFailedEvent,
	stripeClient: Stripe,
) {
	const invoice = event.data.object
	if (!invoice.subscription) {
		throw new Error('Invoice is missing subscription')
	}

	const subscription = await stripeClient.subscriptions.retrieve(
		typeof invoice.subscription === 'string'
			? invoice.subscription
			: invoice.subscription.id,
	)

	await prisma.subscription.update({
		where: {
			stripeId: subscription.id,
		},
		data: {
			status: subscription.status,
		},
	})
}

export async function handleSubscriptionWebhook(
	event:
		| Stripe.CustomerSubscriptionCreatedEvent
		| Stripe.CustomerSubscriptionDeletedEvent
		| Stripe.CustomerSubscriptionPausedEvent
		| Stripe.CustomerSubscriptionPendingUpdateAppliedEvent
		| Stripe.CustomerSubscriptionPendingUpdateExpiredEvent
		| Stripe.CustomerSubscriptionResumedEvent
		| Stripe.CustomerSubscriptionTrialWillEndEvent
		| Stripe.CustomerSubscriptionUpdatedEvent,
) {
	const subscription = event.data.object
	const client = await prisma.client.findUnique({
		where: {
			stripeCustomerId:
				typeof subscription.customer === 'string'
					? subscription.customer
					: subscription.customer.id,
		},
		select: {
			id: true,
			stripeCustomerId: true,
		},
	})

	if (!client) {
		throw new Error('Client not found')
	}

	const price = subscription.items.data[0]?.price
	if (!price) {
		throw new Error('Price not found')
	}

	const data = {
		status: subscription.status,
		priceId: price.id,
		startDate: new Date(subscription.current_period_start * 1000),
		endDate: new Date(subscription.current_period_end * 1000),
		interval: price.recurring?.interval,
		trialStart: subscription.trial_start
			? new Date(subscription.trial_start * 1000)
			: null,
		trialEnd: subscription.trial_end
			? new Date(subscription.trial_end * 1000)
			: null,
	}

	await prisma.$transaction(async tx => {
		await tx.subscription.upsert({
			where: {
				stripeId: subscription.id,
				clientId: client.id,
			},
			create: {
				...data,
				stripeId: subscription.id,
				clientId: client.id,
			},
			update: data,
		})

		const customerId =
			typeof subscription.customer === 'string'
				? subscription.customer
				: subscription.customer.id
		if (
			!client.stripeCustomerId ||
			(customerId && client.stripeCustomerId !== customerId)
		) {
			await tx.client.update({
				where: {
					id: client.id,
				},
				data: {
					stripeCustomerId: customerId,
				},
			})
		}
	})
}

export async function handleAccountUpdated(event: Stripe.AccountUpdatedEvent) {
	const object = event.data.object
	const metadata = StripeAccountMetadataSchema.safeParse(object.metadata)
	if (!metadata.success) {
		throw new Error('Invalid metadata', {cause: metadata.error})
	}
	const clientId = metadata.data.clientId
	await prisma.stripeAccount.upsert({
		where: {
			stripeId: object.id,
		},
		create: {
			stripeId: object.id,
			clientId,
			chargesEnabled: object.charges_enabled,
			detailsSubmitted: object.details_submitted,
		},
		update: {
			chargesEnabled: object.charges_enabled,
			detailsSubmitted: object.details_submitted,
		},
	})
}
