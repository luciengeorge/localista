import {getSymbol} from '@/utils/misc/currencies'
import {cn} from '@/utils/misc/misc'
import currency from 'currency.js'
import type Stripe from 'stripe'
import {Badge} from '../ui/badge'
import {Card, CardContent, CardFooter, CardHeader} from '../ui/card'
import {PlanMarketingFeature} from './plan-marketing-feature'
import {PriceForm} from './price-form'

export function Price({
	price,
	product,
}: {
	price: Stripe.Price
	product: Stripe.Product
}) {
	const symbol = getSymbol(price.currency ?? 'USD')
	const amount = currency(price.unit_amount ?? 0, {
		symbol,
		fromCents: true,
	})

	return (
		<Card
			className={cn(
				'flex flex-col',
				price.recurring?.interval === 'month'
					? 'border-primary order-2'
					: 'order-1 bg-white',
			)}
		>
			<CardHeader className="font-heading uppercase font-semibold text-white bg-primary !rounded-t-lg flex-row items-center justify-between">
				<div className="flex gap-2 items-center font-heading">
					{price.nickname}
					{price.recurring?.interval === 'month' ? (
						<Badge variant="primary">most popular</Badge>
					) : null}
				</div>
				<div className="text-2xl font-bold">{amount.format()}</div>
			</CardHeader>
			<CardContent className="grow mt-6">
				<ul className="space-y-3 text-sm/6">
					{product.marketing_features.map(feature => (
						<PlanMarketingFeature feature={feature} key={feature.name} />
					))}
				</ul>
			</CardContent>
			<CardFooter>
				<div
					className={cn(
						'flex flex-col gap-6 w-full',
						price.recurring?.interval === 'month' ? 'order-4' : 'order-3',
					)}
				>
					<PriceForm price={price} />
				</div>
			</CardFooter>
		</Card>
	)
}
