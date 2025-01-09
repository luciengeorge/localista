import { useFetcher } from '@remix-run/react';
import { loader } from '~/routes/api+/oauth+/$provider'
import { SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME } from '~/components/provider_connection_form';
import { useEffect, useState } from 'react';

export function useIsOauthAuthenticated(provider: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME) {
	const fetcher = useFetcher<typeof loader>();
	const [hasBeenFetched, setHasBeenFetched] = useState(false);

	useEffect(() => {
		if (hasBeenFetched) return;

		fetcher.load(`/api/oauth/${provider}?returnType=boolean`);
		setHasBeenFetched(false);
	}, [hasBeenFetched])

	return Boolean(fetcher.data);
}
