import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {CustomFieldDataType} from '@prisma/client'
import {useState} from 'react'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {type CustomFieldSchema} from '~/routes/contacts+/__contact_form'
import {currencies} from '~/utils/misc'
import NewValueForm from './contact_custom_field_new_value'
import {getDefaultInputType} from './custom_field_form_dialog'
import {ComboboxField, ErrorList, Field} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Label} from './label'
import {PhoneInput} from './phone_input'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export function ContactCustomFieldFieldset({
	config,
	onChange,
}: {
	config: FieldMetadata<z.infer<typeof CustomFieldSchema>>
	onChange?: (latestValue: string) => void
}) {
	const customField = config.getFieldset()
	const existingCustomField = Boolean(customField.id.initialValue)
	const existingContactCustomField = Boolean(
		customField.contactCustomFieldId.initialValue,
	)
	const existingLabel = Boolean(customField.label.initialValue)
	const contactCustomField = customField.customField.getFieldset()
	const defaultDataInputType = getDefaultInputType(
		contactCustomField.datatype.initialValue as CustomFieldDataType,
	)
	const datatypeField = useInputControl(contactCustomField.datatype)
	const defaultDataField = useInputControl(contactCustomField.value)
	const possibleValues = contactCustomField.possibleValues.getFieldList()

	const [newPossibleValues, setNewPossibleValues] = useState<string[]>([])
	function addNewValueToSelectOptions(newValue: string) {
		setNewPossibleValues(prev => [...prev, newValue])
		defaultDataField.change(newValue)
	}

	return (
		<fieldset {...getFieldsetProps(config)}>
			{existingCustomField ? (
				<input
					{...getInputProps(customField.id, {
						type: 'hidden',
					})}
					key={customField.id.key}
				/>
			) : null}
			{existingContactCustomField ? (
				<input
					{...getInputProps(customField.contactCustomFieldId, {type: 'hidden'})}
					key={customField.contactCustomFieldId.key}
				/>
			) : null}
			{existingLabel ? (
				<input
					{...getInputProps(customField.label, {type: 'hidden'})}
					key={customField.label.key}
				/>
			) : null}
			{match(datatypeField.value)
				.with(CustomFieldDataType.SELECT, () => (
					// TODO - Add ability to add a new option to the select inline
					<>
						<input
							{...getInputProps(contactCustomField.value, {type: 'hidden'})}
							key={contactCustomField.value.key}
						/>
						{possibleValues.map(possibleValue => {
							const possibleValueField = possibleValue.getFieldset()
							return (
								<fieldset
									{...getFieldsetProps(possibleValue)}
									key={possibleValue.key}
								>
									<input
										{...getInputProps(possibleValueField.value, {
											type: 'hidden',
										})}
										key={possibleValueField.value.key}
									/>
								</fieldset>
							)
						})}
						<Label>{customField.label.initialValue}</Label>
						<div className="mt-2">
							<Select
								onValueChange={defaultDataField.change}
								value={defaultDataField.value}
							>
								<SelectTrigger>
									<SelectValue
										placeholder={`Select the ${customField.label.initialValue}`}
									/>
								</SelectTrigger>
								<SelectContent>
									{possibleValues?.map(possibleValue =>
										possibleValue.initialValue?.value ? (
											<SelectItem
												key={possibleValue.key}
												value={possibleValue.initialValue?.value}
											>
												{possibleValue.initialValue?.value}
											</SelectItem>
										) : null,
									)}
									{newPossibleValues.map(newValue => (
										<SelectItem key={newValue} value={newValue}>
											{newValue}
										</SelectItem>
									))}
									{customField.id.initialValue ? (
										<NewValueForm
											customFieldId={customField.id.initialValue}
											announceNewValue={addNewValueToSelectOptions}
										/>
									) : null}
								</SelectContent>
							</Select>
						</div>
						<InputErrorWrapper>
							<ErrorList errors={contactCustomField.value.errors} />
						</InputErrorWrapper>
					</>
				))
				.with(CustomFieldDataType.PHONE, () => (
					<div>
						<Label htmlFor={contactCustomField.value.id}>
							{customField.label.initialValue}
						</Label>
						<PhoneInput
							{...getInputProps(contactCustomField.value, {type: 'text'})}
							onChange={defaultDataField.change}
							placeholder="+1 (702) 123-4567"
							className="mt-2"
							key={contactCustomField.value.key}
						/>
						<InputErrorWrapper>
							<ErrorList errors={contactCustomField.value.errors} />
						</InputErrorWrapper>
					</div>
				))
				.with(CustomFieldDataType.MONEY, () => (
					<>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-10">
							<Field
								inputProps={{
									...getInputProps(contactCustomField.value, {
										type: 'number',
									}),
								}}
								labelProps={{
									htmlFor: contactCustomField.value.id,
									children: customField.label.initialValue,
								}}
								errorWrapperClassName="!min-h-0 !p-0"
								key={contactCustomField.value.key}
							/>
							<ComboboxField
								records={currencies}
								inputProps={{
									...getInputProps(contactCustomField.currency, {type: 'text'}),
								}}
								labelProps={{
									htmlFor: contactCustomField.currency.id,
									children: 'Currency',
								}}
								errors={contactCustomField.currency.errors}
								errorsClassNameWrapper="!min-h-0 !p-0"
								comboBoxProps={{immediate: true}}
							/>
						</div>
						<InputErrorWrapper>
							<ErrorList errors={contactCustomField.value.errors} />
						</InputErrorWrapper>
					</>
				))
				.otherwise(() => (
					<Field
						inputProps={{
							...getInputProps(contactCustomField.value, {
								type: defaultDataInputType,
							}),
						}}
						labelProps={{
							children: customField.label.initialValue,
							htmlFor: contactCustomField.value.id,
						}}
						errors={contactCustomField.value.errors}
					/>
				))}
		</fieldset>
	)
}
