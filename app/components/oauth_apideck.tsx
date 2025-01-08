import { useFetcher } from '@remix-run/react'
import { ApideckVault, Connection } from '@apideck/vault-js'
import { SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME } from '~/components/provider_connection_form'
import { action } from '~/routes/api+/oauth+/$provider';
import { Button } from './ui/button'
import { FormEvent, useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';

export const OauthApideckIntegration = ({ provider, sessionToken, onUpdateSessionToken }: { provider: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME, sessionToken: string | null, onUpdateSessionToken: (value: string | null) => unknown }) => {
	const fetcher = useFetcher<typeof action>();
	const form = useRef(null);

	const { open } = ApideckVault;

	const onConnectionChange = (connection: Connection) => {
		console.log(connection);
		fetcher.load(`/api/oauth/${provider}`);
	};
	const defaultVaultOptions = {
		showConsumer: true,
		onConnectionChange: onConnectionChange,
		unifiedApi: 'crm',
		serviceId: provider,
	};
	const onSubmit = (evt: FormEvent<HTMLFormElement>) => {
		evt.preventDefault();

		if (sessionToken) {
			open({ ...defaultVaultOptions, token: sessionToken });
			return;
		}

		fetcher.submit(form.current, { method: 'POST' });
	};

	useEffect(() => {
		console.log('useEffect', fetcher.data);
		onUpdateSessionToken(fetcher.data ? fetcher.data.session_token : null);
	}, [fetcher.data])
	useEffect(() => {
		if (!sessionToken) return;
		open({ ...defaultVaultOptions, token: sessionToken });
	}, [sessionToken]);

	return <form ref={form} method="POST" action={`/api/oauth/${provider}`} onSubmit={onSubmit}>
		<Button variant="default" disabled={fetcher.state === 'submitting'} type="submit">
			{fetcher.state === 'submitting' && <Loader2 className="animate-spin" />}
			Connect Your account
		</Button>
	</form>;
}
