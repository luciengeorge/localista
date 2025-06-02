import PlusSignIcon from "@/components/icons/plus-sign-icon";
import {type action as guestPlusOneAction} from '@/routes/api+/guests+/$id+/plusOnes'
import {type loader as guestEditLoader} from '@/routes/events+/$id+/guests+/$guestId+/edit'
import {GuestPlusOneSchema} from '@/utils/guests/schemas'
import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {MinusSignIcon} from '@hugeicons/react'
import {useFetcher, useLoaderData} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {ErrorList} from '../../forms'
import {InputErrorWrapper} from '../../input_error_wrapper'
import {Button} from '../../ui/button'
import {Label} from '../../ui/label'

function usePlusOnes(guestId: string) {
	const {guest} = useLoaderData<typeof guestEditLoader>()
	const fetcher = useFetcher<typeof guestPlusOneAction>({
		key: `plus-one-form-${guestId}`,
	})
	const intent = fetcher.formData?.get('intent')
	const plusOnes = fetcher.formData?.get('plusOnes')
	if (intent === 'decrement' && plusOnes) return Number(plusOnes) - 1
	if (intent === 'increment' && plusOnes) return Number(plusOnes) + 1

	return guest.plusOnes
}

export function GuestPlusOneForm({guestId}: {guestId: string}) {
	const fetcher = useFetcher<typeof guestPlusOneAction>({
		key: `plus-one-form-${guestId}`,
	})
	const [form, fields] = useForm({
		id: `guest-plus-one-form-${guestId}`,
		constraint: getZodConstraint(GuestPlusOneSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: GuestPlusOneSchema})
		},
	})
	const plusOnes = usePlusOnes(guestId)

	return (
		<fetcher.Form
			{...getFormProps(form)}
			method="POST"
			action={`/api/guests/${guestId}/plusOnes`}
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<Label htmlFor={fields.plusOnes.id}>Plus Ones</Label>
			<div className="flex items-center gap-4 mt-2">
				<Button
					variant="default"
					size="icon"
					disabled={plusOnes === 0}
					name="intent"
					value="decrement"
				>
					<MinusSignIcon className="size-4" />
					<span className="sr-only">Add Plus One</span>
				</Button>
				<input
					{...getInputProps(fields.plusOnes, {type: 'hidden'})}
					value={plusOnes}
				/>
				{plusOnes}
				<Button name="intent" size="icon" value="increment">
					<PlusSignIcon className="size-4" />
					<span className="sr-only">Add Plus One</span>
				</Button>
			</div>
			<InputErrorWrapper>
				{fields.plusOnes.errors ? (
					<ErrorList id={fields.plusOnes.id} />
				) : form.errors ? (
					<ErrorList id={form.errorId} />
				) : null}
			</InputErrorWrapper>
		</fetcher.Form>
	)
}
