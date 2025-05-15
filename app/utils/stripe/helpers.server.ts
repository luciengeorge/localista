import {type Client, type User} from '~/prisma/client'
import {redirectWithToast} from '../cookies/toast.server'
import {prisma} from '../data/db.server'
import {stripe} from '../stripe/stripe.server'
import {StripeSubscriptionStatusSchema} from './schemas'

export const ONE_UNIT = 1
export const TRIAL_PERIOD_DAYS = 31

export function inThirtyDays() {
	return Math.floor(Date.now() / 1000) + TRIAL_PERIOD_DAYS * 24 * 60 * 60
}

export async function getActiveSubscription(clientId: string) {
	return await prisma.subscription.findFirst({
		where: {
			clientId,
			status: {
				in: [
					StripeSubscriptionStatusSchema.Values.active,
					StripeSubscriptionStatusSchema.Values.trialing,
				],
			},
			endDate: {
				gt: new Date(),
			},
		},
		select: {
			id: true,
			stripeId: true,
			status: true,
			endDate: true,
		},
		orderBy: {
			createdAt: 'desc',
		},
	})
}

export async function getStripeCustomerId({
	client,
	user,
}: {
	client: Pick<Client, 'id' | 'name' | 'stripeCustomerId'>
	user: Pick<User, 'email'>
}) {
	if (client.stripeCustomerId) return client.stripeCustomerId

	const stripeCustomer = await stripe.customers.create({
		name: client.name,
		email: user.email,
		metadata: {
			clientId: client.id,
		},
	})

	await prisma.client.update({
		where: {id: client.id},
		data: {
			stripeCustomerId: stripeCustomer.id,
		},
	})

	return stripeCustomer.id
}

export async function saveStripeAccount(
	stripeAccountId: string,
	clientId: string,
	eventId?: string,
) {
	const stripeAccount = await stripe.accounts.retrieve(stripeAccountId)
	await prisma.stripeAccount.upsert({
		where: {
			stripeId: stripeAccountId,
			clientId,
		},
		create: {
			clientId,
			stripeId: stripeAccountId,
			chargesEnabled: stripeAccount.charges_enabled,
			detailsSubmitted: stripeAccount.details_submitted,
		},
		update: {
			chargesEnabled: stripeAccount.charges_enabled,
			detailsSubmitted: stripeAccount.details_submitted,
		},
	})
	throw await redirectWithToast(
		eventId ? `/events/${eventId}/edit` : '/events/new',
		{
			title: 'Stripe account connected',
			description:
				'Your Stripe account has been connected. You can now enable payments for your event.',
			status: 'success',
		},
	)
}
