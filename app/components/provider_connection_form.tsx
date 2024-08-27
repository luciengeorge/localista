import {Form} from '@remix-run/react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {Spinner} from '~/components/spinner.tsx'
import {Button} from '~/components/ui/button.tsx'
import {useIsPending} from '../utils/misc'

// const SALESFORCE_PROVIDER_NAME = 'salesforce'
const INSTAGRAN_PROVIDER_NAME = 'instagram'
const GOOGLE_PROVIDER_NAME = 'google'

export const providerNames = [
	// SALESFORCE_PROVIDER_NAME,
	INSTAGRAN_PROVIDER_NAME,
	GOOGLE_PROVIDER_NAME,
] as const
export const ProviderNameSchema = z.enum(providerNames)
export type ProviderName = z.infer<typeof ProviderNameSchema>

export const providerLabels: Record<ProviderName, string> = {
	// [SALESFORCE_PROVIDER_NAME]: 'Salesforce',
	[INSTAGRAN_PROVIDER_NAME]: 'Instagram',
	[GOOGLE_PROVIDER_NAME]: 'Google',
} as const

export function ProviderConnectionForm({
	redirectTo,
	type,
	providerName,
}: {
	redirectTo?: string | null
	type: 'Connect' | 'Login' | 'Signup'
	providerName: ProviderName
}) {
	const formAction = `/auth/${providerName}`
	const isPending = useIsPending({formAction})
	const isLoading = useSpinDelay(isPending)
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
				className="w-full flex gap-3 mb-2"
				disabled={isPending}
			>
				<span className="inline-flex items-center gap-1.5">
					<span>{type} your account</span>
				</span>
				<Spinner active={isLoading} />
			</Button>
		</Form>
	)
}
