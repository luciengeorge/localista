import { Alert01Icon } from '@hugeicons/react'
import { match } from 'ts-pattern'
import { icons } from '~/routes/settings+/integrations'
import { cn } from '~/utils/misc'
import { ApideckVault } from '@apideck/vault-js'
import { CustomerIoOnboarding } from './customer_io_onboarding'
import {
	CUSTOMER_IO_PROVIDER_NAME,
	EMAIL_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	ProviderConnectionForm,
	ProviderNameSchema,
	SALEFORCE_PROVIDER_NAME,
} from './provider_connection_form'
import { Card, CardContent, CardHeader } from './ui/card'
import { Button } from './ui/button'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'

function OauthCRM() {
	const [isLoading, setIsLoading] = useState(false);
	const [token, setToken] = useState();

	const { open } = ApideckVault;

	const onModalClose = () => setIsLoading(false);

	const openVault = () => {
		setIsLoading(true);

		if (token) open({ token, onClose: onModalClose });
		else {
			return fetch('https://unify.apideck.com/vault/sessions', {
				method: 'post',
				headers: {
					Authorization: 'Bearer sk_live_ff607ce3-f2d7-426a-81eb-912b0036d5ed-EZAulyICVUy6QCpjAND-46e5caa2-a49a-4dd2-93e3-d323a8bf4111',
					'x-apideck-app-id': 'Ky0V5AjNhzC4arpuANCP099IBDZSCnT9rVAND',
					'x-apideck-consumer-id': '3ZaoTOnjam3s4iQ',
				},
			})
				.then(res => res.json())
				.then(response => {
					setToken(response.data.session_token);
					setIsLoading(false);
					open({ token: response.data.session_token, onClose: onModalClose });
				})
				.catch(err => console.error(err));
		}
	};

	return <Button disabled={isLoading} onClick={openVault}>
		{isLoading && <Loader2 className="animate-spin" />}
		Connect
	</Button>;
};

export function MissingProvider({ provider }: { provider: string }) {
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
					.with(SALEFORCE_PROVIDER_NAME, () => <OauthCRM />)
					.with(HUBSPOT_PROVIDER_NAME, () => <OauthCRM />)
					.otherwise(() => (
						<div className="h-9 px-4 py-2 flex items-center justify-center">
							<span className="italic text-gray-400">Coming soon...</span>
						</div>
					))}
			</CardContent>
		</Card>
	)
}
