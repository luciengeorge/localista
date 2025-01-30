import {useFetcher} from '@remix-run/react'
import {useEffect, useState} from 'react'
import type {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {type loader} from '~/routes/api+/oauth+/$provider'

export function useIsOauthAuthenticated(
	provider: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME,
) {
	const fetcher = useFetcher<typeof loader>()
	const [hasBeenFetched, setHasBeenFetched] = useState(false)

	useEffect(() => {
		if (hasBeenFetched) return

		fetcher.load(`/api/oauth/${provider}?returnType=boolean`)
		setHasBeenFetched(false)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [hasBeenFetched])

	return Boolean(fetcher.data)
}
