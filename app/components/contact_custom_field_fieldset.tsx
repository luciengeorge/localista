import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {CustomFieldDataType} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useEffect, useState} from 'react'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {type LoaderReturnType} from '~/routes/events+/$id+/guests+/$guestId+'
import {getCustomFieldInputType} from '~/utils/custom_field/custom_field'
import {type CustomFieldFormFieldSchema} from '~/utils/custom_field/schema'
import {cn, currencies, isFieldHidden} from '~/utils/misc'
import ComboboxSelect from './combox_select'
import {ComboboxField, ErrorList, Field} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {PhoneInput} from './phone_input'
import {Label} from './ui/label'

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

	const customField = customFields?.find(
		cf => cf.id === customFieldFieldset.id.initialValue,
	)

	const capitalLabel = capitalCase(customFieldFieldset.name.initialValue ?? '')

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
						<ComboboxSelect
							value={valueControl.value}
							onValueChange={valueControl.change}
							inputProps={getInputProps(contactCustomField.value, {
								type: 'hidden',
							})}
							label={capitalLabel}
							possibleValues={possibleValues
								.map(pv => pv.initialValue?.value)
								.filter(v => typeof v === 'string')}
							errors={contactCustomField.value.errors}
							loading={loading}
							selectCustomFieldId={customFieldFieldset.id.initialValue}
						/>
					</>
				))
				.with(CustomFieldDataType.PHONE, () => (
					<div>
						<Label htmlFor={contactCustomField.value.id}>{capitalLabel}</Label>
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
									children: capitalLabel,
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
							children: capitalLabel,
							htmlFor: contactCustomField.value.id,
						}}
						errors={contactCustomField.value.errors}
						loading={loading}
					/>
				))}
		</fieldset>
	)
}
