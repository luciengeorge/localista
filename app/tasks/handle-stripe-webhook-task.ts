import {task} from '@trigger.dev/sdk/v3'
import type Stripe from 'stripe'
import {stripe, stripeWithAccount} from '~/utils/stripe/stripe.server'
import {
	handleAccountUpdated,
	handleCheckoutSessionCompleted,
	handleInvoicePaid,
	handleInvoicePaymentFailed,
	handleSubscriptionWebhook,
} from '~/utils/stripe/webhooks.server'

export const handleStripeWebhookTask = task({
	id: 'handle-stripe-webhook',
	run: async ({event}: {event: Stripe.Event}) => {
		const account = event.account
		const stripeClient = account ? stripeWithAccount(account) : stripe
		switch (event.type) {
			case 'checkout.session.completed':
				await handleCheckoutSessionCompleted(event, stripeClient)
				break
			case 'invoice.paid':
				await handleInvoicePaid(event, stripeClient)
				break
			case 'invoice.payment_failed':
				await handleInvoicePaymentFailed(event, stripeClient)
				break
			case 'customer.subscription.created':
			case 'customer.subscription.deleted':
			case 'customer.subscription.paused':
			case 'customer.subscription.pending_update_applied':
			case 'customer.subscription.pending_update_expired':
			case 'customer.subscription.resumed':
			case 'customer.subscription.trial_will_end':
			case 'customer.subscription.updated':
				await handleSubscriptionWebhook(event)
				break
			case 'account.updated':
				await handleAccountUpdated(event)
				break
		}
	},
})
