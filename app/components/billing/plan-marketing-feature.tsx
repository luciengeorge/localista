import {Tick02Icon} from '@hugeicons/react'
import type Stripe from 'stripe'

export function PlanMarketingFeature({
	feature,
}: {
	feature: Stripe.Product.MarketingFeature
}) {
	return (
		<li key={feature.name} className="flex items-center gap-x-3">
			<Tick02Icon
				variant="solid"
				aria-hidden="true"
				className="h-6 w-5 flex-none text-primary"
			/>
			{feature.name}
		</li>
	)
}
