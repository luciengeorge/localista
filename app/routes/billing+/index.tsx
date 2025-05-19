import {Plan} from '@/components/billing/plan'
import {action} from '@/routes/billing'
import {requireUser} from '@/utils/auth/auth.server'
import {stripe} from '@/utils/stripe/stripe.server'
import type Stripe from 'stripe'
import type {Route} from './+types/index'

export {action}

export const handle = {
	breadcrumb: 'plans',
}

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request}: Route.LoaderArgs) {
	const {client} = await requireUser(request)
	const prices = await stripe.prices.list({
		active: true,
		expand: ['data.product'],
	})
	const productMap = new Map<string, Stripe.Price[]>()
	for (const price of prices.data) {
		const product = price.product as Stripe.Product
		if (productMap.has(product.id)) {
			productMap.get(product.id)?.push(price)
		} else {
			productMap.set(product.id, [price])
		}
	}

	return {
		client,
		productMap,
	}
}

export default function Billing({loaderData}: Route.ComponentProps) {
	const {productMap} = loaderData

	return (
		<div className="flex flex-col items-center justify-center">
			<div className="w-full max-w-screen-xl">
				{Array.from(productMap.entries()).map(([productId, prices]) => (
					<Plan key={productId} prices={prices} />
				))}
			</div>
		</div>
	)
}
