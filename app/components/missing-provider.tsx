import {match} from 'ts-pattern'
import {icons} from '~/routes/settings+/integrations'
import {CustomerIoOnboarding} from './customer_io_onboarding'
import {OauthSignin} from './oauth-signin'
import {
	CUSTOMER_IO_PROVIDER_NAME,
	EMAIL_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	ProviderConnectionForm,
	ProviderNameSchema,
	SALESFORCE_PROVIDER_NAME,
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
						<p className="text-sm text-muted-foreground flex items-center gap-1">
							Not Connected
						</p>
					</div>
				</div>
			</CardHeader>
			<CardContent className="flex items-center justify-end h-full !p-2 sm:!p-6">
				{match(providerName)
					.with(EMAIL_PROVIDER_NAME, () => (
						<ProviderConnectionForm
							providerName={providerName}
							type="Connect"
						/>
					))
					.with(CUSTOMER_IO_PROVIDER_NAME, () => <CustomerIoOnboarding />)
					.with(SALESFORCE_PROVIDER_NAME, () => (
						<OauthSignin provider={SALESFORCE_PROVIDER_NAME} />
					))
					.with(HUBSPOT_PROVIDER_NAME, () => (
						<OauthSignin provider={HUBSPOT_PROVIDER_NAME} />
					))
					.with(STRIPE_PROVIDER_NAME, () => (
						<ProviderConnectionForm
							providerName={providerName}
							type="Connect"
							formAction={`/api/billing/account`}
						/>
					))
					.otherwise(() => (
						<div className="h-9 px-4 py-2 flex items-center justify-center">
							<span className="italic text-muted-foreground">
								Coming soon...
							</span>
						</div>
					))}
			</CardContent>
		</Card>
	)
}
