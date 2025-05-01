import {parseWithZod} from '@conform-to/zod'
import {Outlet, data, redirect} from 'react-router'
import type Stripe from 'stripe'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {
	ONE_UNIT,
	getStripeCustomerId,
	inThirtyDays,
} from '~/utils/stripe/helpers.server'
import {SubscriptionFormSchema} from '~/utils/stripe/schemas'
import {stripe} from '~/utils/stripe/stripe.server'
import type {Route} from './+types/billing'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'Billing',
	// TODO: Add back in when ready to collect payments
	// actions: (data: LoaderReturnType) => [
	// 	...(data.client.stripeId
	// 		? [
	// 				{
	// 					label: 'Manage subscriptions',
	// 					to: '/api/billing/manage',
	// 					variant: 'default',
	// 				},
	// 			]
	// 		: []),
	// ],
}

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)

	// TODO: Remove this when ready to collect payments
	throw redirect('/events')
	// return {client}
}

export async function action({request}: Route.ActionArgs) {
	const {user, client} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: SubscriptionFormSchema.transform(async (data, _ctx) => {
			const price = await stripe.prices.retrieve(data.priceId)

			return {
				...data,
				price,
			}
		}),
		async: true,
	})
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}

	const {priceId} = submission.value

	const lineItems = [
		{
			price: priceId,
			quantity: ONE_UNIT,
		},
	] satisfies Stripe.Checkout.SessionCreateParams.LineItem[]

	const stripeCustomerId = await getStripeCustomerId({client, user})
	const session = await stripe.checkout.sessions.create({
		mode: 'subscription',
		line_items: lineItems,
		success_url: `${process.env.DOMAIN}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
		cancel_url: `${process.env.DOMAIN}/billing`,
		client_reference_id: client.id,
		customer: stripeCustomerId,
		subscription_data: {
			trial_end: inThirtyDays(),
			trial_settings: {
				end_behavior: {
					missing_payment_method: 'cancel',
				},
			},
		},
		payment_method_collection: 'if_required',
	})

	if (session.url) {
		throw redirect(session.url)
	}

	return data(
		{
			status: 'error',
			result: submission.reply({
				formErrors: ['Failed to create checkout session'],
			}),
		} as const,
		{
			headers: await createToastHeaders({
				status: 'error',
				title: 'Failed to create checkout session',
				description: 'Please try again later',
			}),
		},
	)
}

export default function Billing() {
	return <Outlet />
}
