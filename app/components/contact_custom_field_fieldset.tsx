import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {CustomFieldDataType} from '@prisma/client'
import {useEffect, useState} from 'react'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {type LoaderReturnType} from '~/routes/events+/$id+/guests+/$guestId+'
import {getCustomFieldInputType} from '~/utils/custom_field/custom_field'
import {type CustomFieldFormFieldSchema} from '~/utils/custom_field/schema'
import {cn, currencies, isFieldHidden} from '~/utils/misc'
import NewValueForm from './contact_custom_field_new_value'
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

interface ContactCustomFieldProps {
	fieldMetaData: FieldMetadata<z.infer<typeof CustomFieldFormFieldSchema>>
	guestListFieldInfos?: LoaderReturnType['guestListFieldInfos']
	customFields?: EditableContact['client']['customFields']
	onChange?: (value?: string) => void
	loading?: boolean
}

export function ContactCustomFieldFieldset({
	fieldMetaData,
	guestListFieldInfos = [],
	customFields,
	onChange,
	loading,
}: ContactCustomFieldProps) {
	const [isFirstRender, setIsFirstRender] = useState(true)
	const customFieldFieldset = fieldMetaData.getFieldset()

	const existingCustomField = Boolean(customFieldFieldset.id.initialValue)
	const existingContactCustomField = Boolean(
		customFieldFieldset.contactCustomFieldId.initialValue,
	)
	const existingLabel = Boolean(customFieldFieldset.name.initialValue)

	const contactCustomField = customFieldFieldset.customFieldData.getFieldset()
	const customFieldInputType = getCustomFieldInputType(
		contactCustomField.datatype.initialValue as CustomFieldDataType,
	)
	const possibleValues = contactCustomField.possibleValues.getFieldList()

	const datatypeControl = useInputControl(contactCustomField.datatype)
	const valueControl = useInputControl(contactCustomField.value)

	const [newPossibleValues, setNewPossibleValues] = useState<string[]>([])
	function addNewValueToSelectOptions(newValue: string) {
		setNewPossibleValues(prev => [...prev, newValue])
	}
	const customField = customFields?.find(
		cf => cf.id === customFieldFieldset.id.initialValue,
	)

	useEffect(() => {
		if (isFirstRender) {
			setIsFirstRender(false)
		} else if (onChange) {
			onChange(valueControl.value)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [valueControl.value])

	const hidden = customField
		? isFieldHidden(guestListFieldInfos, customField.name)
		: false

	return (
		<fieldset
			{...getFieldsetProps(fieldMetaData)}
			className={cn(hidden && 'hidden')}
		>
			{existingCustomField ? (
				<>
					<input
						{...getInputProps(customFieldFieldset.id, {
							type: 'hidden',
						})}
						key={customFieldFieldset.id.key}
					/>
					<input
						{...getInputProps(customFieldFieldset.customFieldId, {
							type: 'hidden',
						})}
						key={customFieldFieldset.customFieldId.key}
					/>
				</>
			) : null}
			{existingContactCustomField ? (
				<input
					{...getInputProps(customFieldFieldset.contactCustomFieldId, {
						type: 'hidden',
					})}
					key={customFieldFieldset.contactCustomFieldId.key}
				/>
			) : null}
			{existingLabel ? (
				<input
					{...getInputProps(customFieldFieldset.name, {type: 'hidden'})}
					key={customFieldFieldset.name.key}
				/>
			) : null}
			{match(datatypeControl.value)
				.with(CustomFieldDataType.SELECT, () => (
					<>
						<input
							{...getInputProps(contactCustomField.value, {type: 'hidden'})}
							key={contactCustomField.value.key}
							value={contactCustomField.value.value}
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
						<Label>{customFieldFieldset.name.initialValue}</Label>
						<div className="mt-2">
							<Select
								onValueChange={valueControl.change}
								value={valueControl.value}
							>
								<SelectTrigger loading={loading}>
									<SelectValue
										placeholder={`Select the ${customFieldFieldset.name.initialValue}`}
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
									{customFieldFieldset.id.initialValue ? (
										<NewValueForm
											customFieldId={customFieldFieldset.id.initialValue}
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
							{customFieldFieldset.name.initialValue}
						</Label>
						<PhoneInput
							{...getInputProps(contactCustomField.value, {type: 'text'})}
							value={valueControl.value}
							onChange={newNumber => valueControl.change(newNumber)}
							placeholder="+1 (702) 123-4567"
							className="mt-2"
							key={contactCustomField.value.key}
							loading={loading}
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
									value: valueControl.value,
									onChange: e => valueControl.change(e.target.value),
								}}
								labelProps={{
									htmlFor: contactCustomField.value.id,
									children: customFieldFieldset.name.initialValue,
								}}
								errorWrapperClassName="!min-h-0 !p-0"
								key={contactCustomField.value.key}
								loading={loading}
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
								type: customFieldInputType,
								ariaAttributes: false,
							}),
							value: valueControl.value,
							onChange: e => valueControl.change(e.target.value),
						}}
						labelProps={{
							children: customFieldFieldset.name.initialValue,
							htmlFor: contactCustomField.value.id,
						}}
						errors={contactCustomField.value.errors}
						loading={loading}
					/>
				))}
		</fieldset>
	)
}
