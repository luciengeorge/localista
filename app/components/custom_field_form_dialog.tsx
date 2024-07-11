import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {CustomFieldDataType} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {useEffect} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {
	CustomFieldFormSchema,
	type action as customFieldAction,
} from '~/routes/customFields+/index'
import {useIsPending} from '~/utils/misc'
import {ComboboxField, ErrorList, Field} from './forms'
import {Label} from './label'
import {PhoneInput} from './phone_input'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {Dialog, DialogContent, DialogHeader} from './ui/dialog'
import {RadioGroup, RadioGroupItem} from './ui/radio-group'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

function getDefaultInputType(datatype?: CustomFieldDataType) {
	switch (datatype) {
		case CustomFieldDataType.NUMBER:
			return 'number'
		case CustomFieldDataType.DATETIME:
			return 'datetime-local'
		case CustomFieldDataType.EMAIL:
			return 'email'
		case CustomFieldDataType.URL:
			return 'url'
		default:
			return 'text'
	}
}

export function CustomFieldFormDialog({
	open,
	setOpen,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
}) {
	const fetcher = useFetcher<typeof customFieldAction>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(CustomFieldFormSchema),
		lastResult: fetcher?.data?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: CustomFieldFormSchema})
		},
	})
	const datatypeField = useInputControl(fields.datatype)
	const defaultDataField = useInputControl(fields.defaultData)
	const selectableItems = Object.keys(CustomFieldDataType)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const defaultDataInputType = getDefaultInputType(
		datatypeField.value as CustomFieldDataType,
	)
	const currencies = Intl.supportedValuesOf('currency').map(currency => ({
		id: currency,
		name: currency,
		value: currency,
	}))

	useEffect(() => {
		if (fetcher.data?.status === 'success') {
			setOpen(false)
		}
	}, [fetcher.data?.status, setOpen])

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent>
				<DialogHeader>Add a new column</DialogHeader>
				<fetcher.Form
					{...getFormProps(form)}
					method="POST"
					action="/customFields"
				>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<Field
						inputProps={{...getInputProps(fields.label, {type: 'text'})}}
						labelProps={{children: 'Name', htmlFor: fields.label.id}}
						errors={fields.label.errors}
					/>

					<Label>Type</Label>
					<div className="mt-2">
						<Select onValueChange={datatypeField.change}>
							<SelectTrigger>
								<SelectValue placeholder="Select a type" />
							</SelectTrigger>
							<SelectContent>
								{selectableItems.map(item => (
									<SelectItem key={item} value={item}>
										{item}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="min-h-[32px] px-4 pb-3 pt-1">
						<ErrorList errors={fields.datatype.errors} />
					</div>

					{match(datatypeField.value)
						.with(CustomFieldDataType.BOOLEAN, () => (
							<>
								<Label>Default Value (optional)</Label>
								<div className="mt-2">
									<RadioGroup defaultValue="true">
										<div className="flex items-center space-x-2">
											<RadioGroupItem value="true" id="option-one" />
											<Label htmlFor="option-one">Yes</Label>
										</div>
										<div className="flex items-center space-x-2">
											<RadioGroupItem value="false" id="option-two" />
											<Label htmlFor="option-two">No</Label>
										</div>
									</RadioGroup>
								</div>
								<div className="min-h-[32px] px-4 pb-3 pt-1">
									<ErrorList errors={fields.datatype.errors} />
								</div>
							</>
						))
						.with(CustomFieldDataType.PHONE, () => (
							<div>
								<Label htmlFor={fields.defaultData.id}>Phone</Label>
								<PhoneInput
									{...getInputProps(fields.defaultData, {type: 'text'})}
									onChange={defaultDataField.change}
									value={defaultDataField.value}
									placeholder="+1 (702) 123-4567"
									className="mt-2"
								/>
								<div className="min-h-[32px]">
									<ErrorList errors={fields.defaultData.errors} />
								</div>
							</div>
						))
						.with(CustomFieldDataType.MONEY, () => (
							<>
								<div className="grid grid-cols-2 gap-3">
									<Field
										inputProps={{
											...getInputProps(fields.defaultData, {type: 'number'}),
										}}
										labelProps={{
											htmlFor: fields.defaultData.id,
											children: 'Default Value (optional)',
										}}
										errorWrapperClassName="!min-h-0 !p-0"
									/>
									<ComboboxField
										records={currencies}
										inputProps={{
											...getInputProps(fields.currency, {type: 'text'}),
										}}
										labelProps={{
											htmlFor: fields.currency.id,
											children: 'Currency',
										}}
										errors={fields.currency.errors}
									/>
								</div>
								<div className="min-h-[32px]">
									<ErrorList errors={fields.defaultData.errors} />
								</div>
							</>
						))
						.otherwise(() => (
							<Field
								inputProps={{
									...getInputProps(fields.defaultData, {
										type: defaultDataInputType,
									}),
								}}
								labelProps={{
									children: 'Default Value (optional)',
									htmlFor: fields.defaultData.id,
								}}
								errors={fields.defaultData.errors}
							/>
						))}

					<ErrorList errors={form.errors} />

					<div className="flex items-center justify-end gap-3">
						<Button type="button" variant="default">
							Cancel
						</Button>
						<Button disabled={isPending} className="gap-3 items-center">
							<span>Save</span> <Spinner active={isLoading} />
						</Button>
					</div>
				</fetcher.Form>
			</DialogContent>
		</Dialog>
	)
}
