import type Stripe from 'stripe'
import {Price} from './price'

interface PlanProps {
	prices: Stripe.Price[]
}

export function Plan({prices}: PlanProps) {
	const product = prices[0]?.product as Stripe.Product | undefined

	if (!product) {
		throw new Error('Product not found')
	}
	return (
		<>
			<h1>{product.name}</h1>
			<p>{product.description}</p>

			<div className="mt-2 grid w-full grid-cols-1 gap-x-6 gap-y-2 lg:grid-cols-2">
				{prices.map(price => (
					<Price key={price.id} price={price} product={product} />
				))}
			</div>
		</>
	)
}
