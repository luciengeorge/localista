import {icons} from '@/routes/settings+/integrations'
import {match} from 'ts-pattern'
import {
	EMAIL_PROVIDER_NAME,
	ProviderConnectionForm,
	ProviderNameSchema,
	STRIPE_PROVIDER_NAME,
} from './provider-connection-form'
import {Card, CardContent, CardHeader} from './ui/card'

export function MissingProvider({provider}: {provider: string}) {
	const providerName = ProviderNameSchema.parse(provider)
	const Icon = icons[providerName] as React.ComponentType<
		React.SVGProps<SVGSVGElement>
	>

	return (
		<Card className="flex items-center justify-between">
			<CardHeader>
				<div className="flex items-center gap-3">
					<Icon className="size-12" />

					<div>
						<h3 className="text-lg font-semibold">{providerName}</h3>
						<p className="flex items-center gap-1 text-sm text-muted-foreground">
							Not Connected
						</p>
					</div>
				</div>
			</CardHeader>
			<CardContent className="flex h-full items-center justify-end !p-2 sm:!p-6">
				{match(providerName)
					.with(EMAIL_PROVIDER_NAME, () => (
						<ProviderConnectionForm
							providerName={providerName}
							type="Connect"
						/>
					))
					.with(STRIPE_PROVIDER_NAME, () => (
						<ProviderConnectionForm
							providerName={providerName}
							type="Connect"
							formAction={`/api/billing/account`}
						/>
					))
					.otherwise(() => (
						<div className="flex h-9 items-center justify-center px-4 py-2">
							<span className="italic text-muted-foreground">
								Coming soon...
							</span>
						</div>
					))}
			</CardContent>
		</Card>
	)
}
