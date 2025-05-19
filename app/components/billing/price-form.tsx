import {type action as billingAction} from '@/routes/billing'
import {SubscriptionFormSchema} from '@/utils/stripe/schemas'
import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import type Stripe from 'stripe'
import {ErrorList} from '../forms'
import {Button} from '../ui/button'

export function PriceForm({price}: {price: Stripe.Price}) {
	const fetcher = useFetcher<typeof billingAction>()
	const [form, fields] = useForm({
		id: `plan-${price.id}-form`,
		constraint: getZodConstraint(SubscriptionFormSchema),
		defaultValue: {
			priceId: price.id,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: SubscriptionFormSchema})
		},
	})

	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	return (
		<fetcher.Form
			{...getFormProps(form)}
			method="POST"
			className="w-full flex flex-col gap-6"
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<input {...getInputProps(fields.priceId, {type: 'hidden'})} />
			<Button
				aria-describedby={price.id}
				className="w-full"
				disabled={isPending}
				loading={isLoading}
			>
				Purchase now
			</Button>
			{form.errors ? <ErrorList errors={form.errors} /> : null}
		</fetcher.Form>
	)
}
