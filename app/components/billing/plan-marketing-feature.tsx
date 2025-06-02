import TickMarkIcon from "@/components/icons/tick-mark-icon";
import type Stripe from 'stripe'

export function PlanMarketingFeature({
	feature,
}: {
	feature: Stripe.Product.MarketingFeature
}) {
	return (
		<li key={feature.name} className="flex items-center gap-x-3">
			<TickMarkIcon
				variant="solid"
				aria-hidden="true"
				className="h-6 w-5 flex-none text-primary"
			/>
			{feature.name}
		</li>
	)
}
