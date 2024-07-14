import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {CustomFieldDataType} from '@prisma/client'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {type CustomFieldSchema} from '~/routes/contacts+/__contact_form'
import {currencies} from '~/utils/misc'
import {getDefaultInputType} from './custom_field_form_dialog'
import {ComboboxField, ErrorList, Field} from './forms'
import {Label} from './label'
import {PhoneInput} from './phone_input'
import {RadioGroup, RadioGroupItem} from './ui/radio-group'

export function ContactCustomFieldFieldset({
	config,
}: {
	config: FieldMetadata<z.infer<typeof CustomFieldSchema>>
}) {
	const customField = config.getFieldset()
	const existingCustomField = Boolean(customField.id.initialValue)
	const existingContactCustomField = Boolean(
		customField.contactCustomFieldId.initialValue,
	)
	const existingLabel = Boolean(customField.label.initialValue)
	const defaultDataInputType = getDefaultInputType(
		customField.datatype.initialValue as CustomFieldDataType,
	)
	const datatypeField = useInputControl(customField.datatype)
	const dataField = useInputControl(customField.data)

	return (
		<fieldset {...getFieldsetProps(config)}>
			{existingCustomField ? (
				<input {...getInputProps(customField.id, {type: 'hidden'})} />
			) : null}
			{existingContactCustomField ? (
				<input
					{...getInputProps(customField.contactCustomFieldId, {type: 'hidden'})}
				/>
			) : null}
			{existingLabel ? (
				<input {...getInputProps(customField.label, {type: 'hidden'})} />
			) : null}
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
							<ErrorList errors={customField.data.errors} />
						</div>
					</>
				))
				.with(CustomFieldDataType.PHONE, () => (
					<div>
						<Label htmlFor={customField.data.id}>Phone</Label>
						<PhoneInput
							{...getInputProps(customField.data, {type: 'text'})}
							onChange={dataField.change}
							// value={dataField.value}
							placeholder="+1 (702) 123-4567"
							className="mt-2"
						/>
						<div className="min-h-[32px]">
							<ErrorList errors={customField.data.errors} />
						</div>
					</div>
				))
				.with(CustomFieldDataType.MONEY, () => (
					<>
						<div className="grid grid-cols-2 gap-3">
							<Field
								inputProps={{
									...getInputProps(customField.data, {type: 'number'}),
								}}
								labelProps={{
									htmlFor: customField.data.id,
									children: customField.label.initialValue,
								}}
								errorWrapperClassName="!min-h-0 !p-0"
							/>
							<ComboboxField
								records={currencies}
								inputProps={{
									...getInputProps(customField.currency, {type: 'text'}),
								}}
								labelProps={{
									htmlFor: customField.currency.id,
									children: 'Currency',
								}}
								errors={customField.currency.errors}
								errorsClassNameWrapper="!min-h-0 !p-0"
							/>
						</div>
						<div className="min-h-[32px]">
							<ErrorList errors={customField.data.errors} />
						</div>
					</>
				))
				.otherwise(() => (
					<Field
						inputProps={{
							...getInputProps(customField.data, {
								type: defaultDataInputType,
							}),
						}}
						labelProps={{
							children: customField.label.initialValue,
							htmlFor: customField.data.id,
						}}
						errors={customField.data.errors}
					/>
				))}
		</fieldset>
	)
}
