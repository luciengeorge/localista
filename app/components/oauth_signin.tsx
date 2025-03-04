import {useNavigation} from '@remix-run/react'
import {useMemo} from 'react'
import {
	type HUBSPOT_PROVIDER_NAME,
	type SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {Form} from './forms'
import {Spinner} from './spinner'
import {Button} from './ui/button'

export const OauthSignin = ({
	provider,
}: {
	provider: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME
}) => {
	const navigation = useNavigation()
	const isLoading = useMemo(() => {
		if (navigation.formAction === undefined) return false
		if (navigation.formAction.includes(provider) === false) return false
		if (navigation.state !== 'loading' && navigation.state !== 'submitting')
			return false

		return true
	}, [navigation.formAction, navigation.state, provider])

	return (
		<Form method="post" action={`/api/oauth/${provider}`}>
			<Button
				variant="default"
				name="intent"
				value="post"
				disabled={isLoading}
				type="submit"
			>
				Connect Your account
				<Spinner active={isLoading} className="text-foreground" />
			</Button>
		</Form>
	)
}
