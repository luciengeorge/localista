import {Button} from '@/components/ui/button.tsx'
import {useIsPending} from '@/hooks/use-is-pending'
import {useSearchParams} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {Form} from './forms'

export const INSTAGRAM_PROVIDER_NAME = 'instagram'
export const EMAIL_PROVIDER_NAME = 'email'
export const FRAMER_PROVIDER_NAME = 'framer'
export const STRIPE_PROVIDER_NAME = 'stripe'
export const STRIPE_CONNECT_PROVIDER_NAME = 'stripe-connect'

export const providerNames = [
	EMAIL_PROVIDER_NAME,
	STRIPE_PROVIDER_NAME,
] as const
export const ProviderNameSchema = z.enum(providerNames)
export type ProviderName = z.infer<typeof ProviderNameSchema>

export const providerLabels: Record<ProviderName, string> = {
	[EMAIL_PROVIDER_NAME]: 'Email',

	[STRIPE_PROVIDER_NAME]: 'Stripe',
} as const

export function ProviderConnectionForm({
	type,
	providerName,
	formAction = `/auth/${providerName}`,
}: {
	type: 'Connect' | 'Login' | 'Signup' | 'Reconnect'
	providerName: ProviderName
	formAction?: string
}) {
	const isPending = useIsPending({formAction})
	const isLoading = useSpinDelay(isPending)
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')

	return (
		<Form
			className="flex items-center justify-center gap-2"
			action={formAction}
			method="POST"
		>
			{redirectTo ? (
				<input type="hidden" name="redirectTo" value={redirectTo} />
			) : null}
			<Button
				type="submit"
				className="w-full"
				disabled={isPending}
				variant="default"
				loading={isLoading}
			>
				{type} your account
			</Button>
		</Form>
	)
}
