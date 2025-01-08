import { Alert01Icon } from '@hugeicons/react'
import { match } from 'ts-pattern'
import { icons } from '~/routes/settings+/integrations'
import { cn } from '~/utils/misc'
import { CustomerIoOnboarding } from './customer_io_onboarding'
import { OauthApideckIntegration } from './oauth_apideck'
import {
	CUSTOMER_IO_PROVIDER_NAME,
	EMAIL_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	ProviderConnectionForm,
	ProviderNameSchema,
	SALESFORCE_PROVIDER_NAME,
} from './provider_connection_form'
import { Card, CardContent, CardHeader } from './ui/card'


export function MissingProvider({ provider, sessionToken, onUpdateSessionToken }: { provider: string, sessionToken: string | null, onUpdateSessionToken: () => unknown }) {
	const providerName = ProviderNameSchema.parse(provider)
	const Icon = icons[providerName] as React.ComponentType<
		React.SVGProps<SVGSVGElement>
	>

	return (
		<Card className="flex items-center justify-between">
			<CardHeader>
				<div className="flex items-center gap-3">
					<div
						className={cn({
							'bg-red-500 rounded-full size-12 flex items-center justify-center':
								providerName === 'email',
						})}
					>
						<Icon
							className={cn(
								providerName === 'email' ? 'size-8 text-white' : 'size-12',
							)}
							// @ts-expect-error
							variant="solid"
						/>
					</div>
					<div>
						<h3 className="text-lg font-semibold">{providerName}</h3>
						<p className="text-sm text-gray-500 flex items-center gap-1">
							Not Connected <Alert01Icon className="size-4 " />
						</p>
					</div>
				</div>
			</CardHeader>
			<CardContent className="flex items-end justify-end h-full !p-2 sm:!p-6">
				{match(providerName)
					.with(EMAIL_PROVIDER_NAME, () => (
						<ProviderConnectionForm
							providerName={providerName}
							type="Connect"
						/>
					))
					.with(CUSTOMER_IO_PROVIDER_NAME, () => <CustomerIoOnboarding />)
					.with(SALESFORCE_PROVIDER_NAME, () => < OauthApideckIntegration provider={SALESFORCE_PROVIDER_NAME} sessionToken={sessionToken} onUpdateSessionToken={onUpdateSessionToken} />)
					.with(HUBSPOT_PROVIDER_NAME, () => <OauthApideckIntegration provider={HUBSPOT_PROVIDER_NAME} sessionToken={sessionToken} onUpdateSessionToken={onUpdateSessionToken} />)
					.otherwise(() => (
						<div className="h-9 px-4 py-2 flex items-center justify-center">
							<span className="italic text-gray-400">Coming soon...</span>
						</div>
					))}
			</CardContent>
		</Card>
	)
}
