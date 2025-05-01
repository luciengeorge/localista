import {redirect} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {getActiveSubscription} from '~/utils/stripe/helpers.server'
import {stripe} from '~/utils/stripe/stripe.server'
import type {Route} from './+types/manage'

export async function loader({request}: Route.LoaderArgs) {
	const {client} = await requireUser(request)
	const activeSubscription = await getActiveSubscription(client.id)

	const session = client.stripeCustomerId
		? await stripe.billingPortal.sessions.create({
				customer: client.stripeCustomerId,
				return_url: `${process.env.DOMAIN}/billing`,
				...(activeSubscription
					? {
							flow_data: {
								type: 'subscription_update',
								subscription_update: {
									subscription: activeSubscription.stripeId,
								},
							},
						}
					: {}),
			})
		: null

	if (session) {
		return redirect(session.url)
	}

	return await redirectWithToast('/billing', {
		status: 'error',
		title: 'Billing portal not found',
		description: "We couldn't open the billing portal.",
	})
}
