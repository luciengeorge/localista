import { useFetcher } from '@remix-run/react'
import { ApideckVault, Connection } from '@apideck/vault-js'
import { SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME } from '~/components/provider_connection_form'
import { action } from '~/routes/api+/oauth+/$provider';
import { Button } from './ui/button'
import { FormEvent, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

export const OauthApideckIntegration = ({ provider }: { provider: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME }) => {
	const fetcher = useFetcher<typeof action>();

	const { open } = ApideckVault;
	const onConnectionChange = (connection: Connection) => {
		console.log(connection);
		fetcher.load(`/api/oauth/${provider}?id=${connection.id}&state=${connection.state}`);
	};
	const defaultVaultOptions = {
		showConsumer: true,
		onConnectionChange: onConnectionChange,
		unifiedApi: 'crm',
		serviceId: provider,
	};



	const onSubmit = (evt: FormEvent<HTMLFormElement>) => {
		evt.preventDefault();
		console.log('onSubmit');

		if (fetcher.data) {
			open({ ...defaultVaultOptions, token: fetcher.data.session_token });
			return;
		}

		fetcher.submit(event?.target, { method: 'POST' });
	};

	useEffect(() => {
		if (fetcher.data) {
			open({ ...defaultVaultOptions, token: fetcher.data.session_token });
		};
		console.log('useEffect', fetcher.data);
	}, [fetcher.data])

	return <form method="POST" action={`/api/oauth/${provider}`} onSubmit={onSubmit}>
		<Button variant="default" disabled={fetcher.state === 'submitting'} type="submit">
			{fetcher.state === 'submitting' && <Loader2 className="animate-spin" />}
			Connect Your account
		</Button>
	</form>;
}
