import { useFetcher } from '@remix-run/react'
import { ApideckVault } from '@apideck/vault-js'
import { SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME } from '~/components/provider_connection_form'
import { action } from '~/routes/api+/oauth+/$provider';
import { Button } from './ui/button'
import { FormEvent } from 'react';
import { Loader2 } from 'lucide-react';

export const OauthApideckIntegration = ({ provider }: { provider: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME }) => {
	const fetcher = useFetcher<typeof action>();

	const { open } = ApideckVault;
	const defaultVaultOptions = {
		showConsumer: true,
		onConnectionChange: (connection) => console.log(connection),
		unifiedApi: 'crm',
		serviceId: provider,
	};

	const onSubmit = (evt: FormEvent<HTMLFormElement>) => {
		evt.preventDefault();

		if (fetcher.data) {
			open({ ...defaultVaultOptions, token: fetcher.data.session_token });
			return;
		}

		fetcher.submit(event?.target, { method: 'POST' });
	};

	return <form method="POST" action={`/api/oauth/${provider}`} onSubmit={onSubmit}>
		<Button variant="default" disabled={fetcher.state === 'submitting'} type="submit">
			{fetcher.state === 'submitting' && <Loader2 className="animate-spin" />}
			Connect Your account
		</Button>
	</form>;
}
