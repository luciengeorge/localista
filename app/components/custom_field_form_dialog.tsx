import {
	getFieldsetProps,
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ColumnInsertIcon} from '@hugeicons/react'
import {CustomFieldDataType} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {useCallback, useEffect} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {
	CustomFieldFormSchema,
	type action as customFieldAction,
} from '~/routes/customFields+/index'
import {currencies, useIsPending} from '~/utils/misc'
import {ComboboxField, ErrorList, Field} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Label} from './label'
import {PhoneInput} from './phone_input'
import {PossibleValuesFieldset} from './possible_values_fieldset'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {Dialog, DialogContent, DialogHeader, DialogTitle} from './ui/dialog'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export function getDefaultInputType(datatype?: CustomFieldDataType) {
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
		defaultValue: {
			customField: {
				possibleValues: [{value: ''}],
			},
		},
	})

	const customFieldFieldset = fields.customField.getFieldset()
	const possibleValuesField = customFieldFieldset.possibleValues.getFieldList()
	const datatypeField = useInputControl(fields.datatype)
	const defaultDataField = useInputControl(customFieldFieldset.value)
	const fieldsetDatatype = useInputControl(customFieldFieldset.datatype)
	const selectableItems = Object.keys(CustomFieldDataType)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const defaultDataInputType = getDefaultInputType(
		datatypeField.value as CustomFieldDataType,
	)
	const onValueChange = useCallback(
		(value: string) => {
			fieldsetDatatype.change(value)
			datatypeField.change(value)
		},
		[datatypeField, fieldsetDatatype],
	)

	useEffect(() => {
		if (fetcher.data?.status === 'success') {
			setOpen(false)
		}
	}, [fetcher.data?.status, setOpen])

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent>
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0 sm:h-10 sm:w-10">
						<ColumnInsertIcon
							className="h-6 w-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Create a custom field</DialogTitle>
						</DialogHeader>
					</div>
				</div>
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
						<Select
							onValueChange={onValueChange}
							defaultValue={datatypeField.value}
						>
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
					<InputErrorWrapper>
						<ErrorList errors={fields.datatype.errors} />
					</InputErrorWrapper>
					<fieldset {...getFieldsetProps(fields.customField)}>
						{match(datatypeField.value)
							.with(CustomFieldDataType.SELECT, () => (
								<>
									<span className="text-secondary-500 italic">
										Enter all possible selectable values
									</span>
									{possibleValuesField.map((config, index) => (
										<PossibleValuesFieldset
											config={config}
											form={form}
											fields={fields}
											index={index}
											key={config.key}
										/>
									))}
									<div className="flex justify-end">
										<Button
											variant="link"
											className="mb-3"
											{...form.insert.getButtonProps({
												name: customFieldFieldset.possibleValues.name,
											})}
										>
											Add another value
										</Button>
									</div>
									<Field
										inputProps={{
											...getInputProps(customFieldFieldset.value, {
												type: defaultDataInputType,
											}),
										}}
										labelProps={{
											children: 'Default Value (optional)',
											htmlFor: customFieldFieldset.value.id,
										}}
										errors={customFieldFieldset.value.errors}
									/>
								</>
							))
							.with(CustomFieldDataType.PHONE, () => (
								<div>
									<Label htmlFor={customFieldFieldset.value.id}>Phone</Label>
									<PhoneInput
										{...getInputProps(customFieldFieldset.value, {
											type: 'text',
										})}
										onChange={defaultDataField.change}
										defaultValue={defaultDataField.value}
										placeholder="+1 (702) 123-4567"
										className="mt-2"
									/>
									<InputErrorWrapper>
										<ErrorList errors={customFieldFieldset.value.errors} />
									</InputErrorWrapper>
								</div>
							))
							.with(CustomFieldDataType.MONEY, () => (
								<>
									<div className="grid grid-cols-2 gap-3">
										<Field
											inputProps={{
												...getInputProps(customFieldFieldset.value, {
													type: 'number',
												}),
											}}
											labelProps={{
												htmlFor: customFieldFieldset.value.id,
												children: 'Default Value (optional)',
											}}
											errorWrapperClassName="!min-h-0 !p-0"
										/>
										<ComboboxField
											records={currencies}
											inputProps={{
												...getInputProps(customFieldFieldset.currency, {
													type: 'text',
												}),
											}}
											labelProps={{
												htmlFor: customFieldFieldset.currency.id,
												children: 'Currency',
											}}
											errors={customFieldFieldset.currency.errors}
											errorsClassNameWrapper="!min-h-0 !p-0"
											comboBoxProps={{immediate: true}}
										/>
									</div>
									<InputErrorWrapper>
										<ErrorList errors={customFieldFieldset.value.errors} />
									</InputErrorWrapper>
								</>
							))
							.otherwise(() => {
								return (
									<Field
										inputProps={{
											...getInputProps(customFieldFieldset.value, {
												type: defaultDataInputType,
											}),
										}}
										labelProps={{
											children: 'Default Value (optional)',
											htmlFor: customFieldFieldset.value.id,
										}}
										errors={customFieldFieldset.value.errors}
									/>
								)
							})}
						<ErrorList errors={fields.customField.errors} />
					</fieldset>

					<ErrorList errors={form.errors} />

					<div className="flex items-center justify-end gap-3">
						<Button
							type="button"
							variant="default"
							onClick={() => setOpen(false)}
						>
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
