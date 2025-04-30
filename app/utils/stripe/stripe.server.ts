import {remember} from '@epic-web/remember'
import Stripe from 'stripe'

export const stripe = remember(
	'stripe',
	() => new Stripe(process.env.STRIPE_SECRET_KEY),
)

export const stripeWithAccount = (accountId: string) =>
	remember(
		`stripe-with-account-${accountId}`,
		() =>
			new Stripe(process.env.STRIPE_SECRET_KEY, {
				stripeAccount: accountId,
			}),
	)
