import {ApideckVault} from '@apideck/vault-js'
import {useFetcher} from '@remix-run/react'
import {Loader2} from 'lucide-react'
import {type FormEvent, useEffect, useRef} from 'react'
import {
	type HUBSPOT_PROVIDER_NAME,
	type SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {type action} from '~/routes/api+/oauth+/$provider'
import {Button} from './ui/button'

export const OauthApideckIntegration = ({
	provider,
}: {
	provider: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME
}) => {
	const fetcher = useFetcher<typeof action>()
	const form = useRef(null)

	const {open} = ApideckVault

	const defaultVaultOptions = {
		showConsumer: true,
		onClose: () => fetcher.load(`/api/oauth/${provider}`),
		unifiedApi: 'crm',
		serviceId: provider,
	}
	const onSubmit = (evt: FormEvent<HTMLFormElement>) => {
		evt.preventDefault()

		if (fetcher.data) {
			open({...defaultVaultOptions, token: fetcher.data.session_token})
			return
		}

		fetcher.submit(form.current, {method: 'POST'})
	}

	useEffect(() => {
		if (fetcher.data) {
			open({...defaultVaultOptions, token: fetcher.data.session_token})
			return
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fetcher.data])

	return (
		<form
			ref={form}
			method="POST"
			action={`/api/oauth/${provider}`}
			onSubmit={onSubmit}
		>
			<Button
				variant="default"
				disabled={fetcher.state === 'submitting'}
				type="submit"
			>
				{fetcher.state === 'submitting' && <Loader2 className="animate-spin" />}
				Connect Your account
			</Button>
		</form>
	)
}
