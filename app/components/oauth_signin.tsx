import {useNavigation, useSearchParams} from '@remix-run/react'
import {Loader2} from 'lucide-react'
import {
	type HUBSPOT_PROVIDER_NAME,
	type SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {Form} from './forms'
import {Button} from './ui/button'

export const OauthSignin = ({
	provider,
}: {
	provider: typeof SALESFORCE_PROVIDER_NAME | typeof HUBSPOT_PROVIDER_NAME
}) => {
	const navigation = useNavigation()
	const [searchParams] = useSearchParams()

	return (
		<Form method="post" action={`/api/oauth/${provider}`}>
			<Button
				variant="default"
				name="intent"
				value="post"
				disabled={
					navigation.state !== 'idle' && searchParams.get('type') ? true : false
				}
				type="submit"
			>
				{navigation.state !== 'idle' &&
					searchParams.get('type') === provider && (
						<Loader2 className="animate-spin" />
					)}
				Connect Your account
			</Button>
		</Form>
	)
}
