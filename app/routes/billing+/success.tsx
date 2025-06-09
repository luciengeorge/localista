import {buttonVariants} from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {requireUser} from '@/utils/auth/auth.server'
import {cn} from '@/utils/misc/misc'
import {
	StripeCheckoutSessionModeSchema,
	StripeCheckoutSessionStatusSchema,
	StripePaymentIntentStatusSchema,
	StripeSubscriptionStatusSchema,
} from '@/utils/stripe/schemas'
import {stripe} from '@/utils/stripe/stripe.server'
import {AlertDiamondIcon, CheckmarkBadge02Icon} from '@hugeicons/react'
import confetti from 'canvas-confetti'
import {useEffect} from 'react'
import {Link, redirect} from 'react-router'
import type Stripe from 'stripe'
import type {Route} from './+types/success'

export function meta({matches}: Route.MetaArgs) {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Payment successful | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Payment successful | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/billing/success`,
		},
	]
}

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)

	const url = new URL(request.url)
	const searchParams = new URLSearchParams(url.searchParams)
	const sessionId = searchParams.get('session_id')

	if (!sessionId) {
		return redirect('/billing')
	}

	const session = await stripe.checkout.sessions.retrieve(sessionId, {
		expand: ['payment_intent', 'subscription'],
	})
	const {mode, status: sessionStatus} = session

	if (mode === StripeCheckoutSessionModeSchema.Values.setup) {
		return redirect('/billing')
	}

	const status =
		mode === 'payment'
			? (session.payment_intent as Stripe.PaymentIntent).status
			: (session.subscription as Stripe.Subscription).status

	const successful =
		(status === StripePaymentIntentStatusSchema.Values.succeeded ||
			status === StripeSubscriptionStatusSchema.Values.active ||
			status === StripeSubscriptionStatusSchema.Values.trialing) &&
		sessionStatus === StripeCheckoutSessionStatusSchema.Values.complete

	return {successful}
}

export default function BillingSuccess({loaderData}: Route.ComponentProps) {
	const {successful} = loaderData

	useEffect(() => {
		if (successful) {
			confetti({
				particleCount: 200,
				origin: {
					x: 0.5,
					y: 0.5,
				},
				spread: 90,
			})
		}
	}, [successful])

	return (
		<div className="mt-96 flex flex-col items-center justify-center">
			<Card>
				<CardHeader className="items-center justify-center">
					{successful ? (
						<CheckmarkBadge02Icon
							className="size-20 text-emerald-500"
							variant="solid"
						/>
					) : (
						<AlertDiamondIcon className="size-20 text-warning" />
					)}
					<CardTitle>
						{successful ? 'Payment successful' : 'Payment failed'}
					</CardTitle>
				</CardHeader>
				<CardContent>
					<p>
						{successful
							? 'Thank you for your purchase! You can now create an event'
							: 'There was an error processing your payment. Please try again.'}
					</p>
				</CardContent>
				<CardFooter>
					{successful ? (
						<Link to="/events/new" className={cn(buttonVariants(), 'w-full')}>
							Create an event
						</Link>
					) : (
						<Link to="/billing" className={cn(buttonVariants(), 'w-full')}>
							Try again
						</Link>
					)}
				</CardFooter>
			</Card>
		</div>
	)
}
