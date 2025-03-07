import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {EuroIcon} from '@hugeicons/react'
import {CustomFieldDataType, type CustomField} from '@prisma/client'
import {capitalCase} from 'change-case'
import IntlTelInput from 'intl-tel-input/react'
import {useEffect, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {useHydrated} from '~/hooks/use-hydrated'
import {type action as addPossibleValueAction} from '~/routes/api+/customFields+/$id.addPossibleValue'
import {type action as removePossibleValueAction} from '~/routes/api+/customFields+/$id.removePossibleValue'
import {type LoaderReturnType} from '~/routes/events+/$id+/guests+/$guestId+'
import {
	getCustomFieldInputType,
	IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_ID,
} from '~/utils/custom_field/custom_field'
import {type CustomFieldFormFieldSchema} from '~/utils/custom_field/schema'
import {cn, currencies, getParsedPhoneNumber, isFieldHidden} from '~/utils/misc'
import {
	ComboboxField,
	ErrorList,
	Field,
	SwitchField,
	TextareaField,
} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import ComboBoxInput from './ui/combobox_input'
import {INPUT_CLASSNAMES} from './ui/input'
import {Label} from './ui/label'
import MultiChoiceInput from './ui/multichoice_input'

interface ContactCustomFieldProps {
	fieldMetaData: FieldMetadata<z.infer<typeof CustomFieldFormFieldSchema>>
	guestListFieldInfos?: LoaderReturnType['guestListFieldInfos']
	customFields?: Pick<
		CustomField,
		'id' | 'name' | 'label' | 'datatype' | 'defaultData'
	>[]
	onChange?: (value?: string) => void
	loading?: boolean
	hideLabel?: boolean
	publicMode?: boolean
	placeholder?: string
	style?: React.CSSProperties
	errors?: string[]
}

export function ContactCustomFieldFieldset({
	fieldMetaData,
	guestListFieldInfos = [],
	customFields,
	onChange,
	loading,
	publicMode = true,
	placeholder,
	hideLabel,
	style,
	errors,
}: ContactCustomFieldProps) {
	const [isFirstRender, setIsFirstRender] = useState(true)
	const customFieldFieldset = fieldMetaData.getFieldset()
	const isHydrated = useHydrated()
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

	const csrfToken = useAuthenticityToken()
	const createPossibleValueFetcher =
		useAsyncFetcher<typeof addPossibleValueAction>()
	async function createPossibleValue(value: string) {
		if (
			createPossibleValueFetcher.state === 'idle' &&
			customFieldFieldset.id.initialValue
		) {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('value', capitalCase(value))
			createPossibleValueFetcher.submit(formData, {
				action: `/api/customFields/${customFieldFieldset.id.initialValue}/addPossibleValue`,
				method: 'POST',
			})
		}
	}

	const removePossibleValueFetcher =
		useAsyncFetcher<typeof removePossibleValueAction>()
	async function removePossibleValue(value: string) {
		if (
			removePossibleValueFetcher.state === 'idle' &&
			customFieldFieldset.id.initialValue
		) {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('value', value)
			const data = await removePossibleValueFetcher.submit(formData, {
				action: `/api/customFields/${customFieldFieldset.id.initialValue}/removePossibleValue`,
				method: 'POST',
			})
			if (data?.status !== 'success') {
				throw new Error('Failed to remove possible value')
			}
		}
	}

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
			className={cn('w-full', hidden && 'hidden')}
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
					<input
						{...getInputProps(contactCustomField.datatype, {
							type: 'hidden',
						})}
						key={contactCustomField.datatype.key}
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
						<ComboBoxInput
							label={capitalLabel}
							inputProps={getInputProps(contactCustomField.value, {
								type: 'hidden',
							})}
							value={valueControl.value}
							onValueChange={valueControl.change}
							options={possibleValues
								.map(pv =>
									pv.initialValue?.value
										? {value: pv.initialValue.value}
										: null,
								)
								.filter(option => option !== null)
								.sort((a, b) =>
									IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_ID ===
									customFieldFieldset.id.initialValue
										? a > b
											? 1
											: 0
										: a.value
												.toLowerCase()
												.localeCompare(b.value.toLowerCase()),
								)}
							loading={loading}
							errors={errors ?? contactCustomField.value.errors}
							onNewOption={publicMode ? undefined : createPossibleValue}
							onOptionRemove={
								publicMode
									? undefined
									: async (value: string) => {
											await removePossibleValue(value)
										}
							}
							placeholder={placeholder}
							hideLabel={hideLabel}
							style={style}
						/>
					</>
				))
				.with(CustomFieldDataType.MULTICHOICE, () => (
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
						<MultiChoiceInput
							label={capitalLabel}
							inputProps={getInputProps(contactCustomField.value, {
								type: 'hidden',
							})}
							value={valueControl.value}
							onValueChange={valueControl.change}
							options={possibleValues
								.map(pv =>
									pv.initialValue?.value
										? {value: pv.initialValue.value}
										: null,
								)
								.filter(option => option !== null)
								.sort((a, b) =>
									IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_ID ===
									customFieldFieldset.id.initialValue
										? a > b
											? 1
											: 0
										: a.value
												.toLowerCase()
												.localeCompare(b.value.toLowerCase()),
								)}
							errors={errors ?? contactCustomField.value.errors}
							onNewOption={publicMode ? undefined : createPossibleValue}
							onOptionRemove={
								publicMode
									? undefined
									: async (value: string) => {
											await removePossibleValue(value)
										}
							}
							hideLabel={hideLabel}
							style={style}
						/>
					</>
				))
				.with(CustomFieldDataType.PHONE, () => {
					const phone = getParsedPhoneNumber(valueControl.value)
					const customFieldValueProps = getInputProps(
						contactCustomField.value,
						{
							type: 'text',
						},
					)
					return (
						<div>
							{hideLabel ? null : (
								<Label htmlFor={contactCustomField.value.id}>
									{capitalLabel}
								</Label>
							)}
							<div className="mt-2 [&>.iti]:w-full">
								{isHydrated ? (
									<IntlTelInput
										initialValue={valueControl.value}
										inputProps={{
											...customFieldValueProps,
											key: customFieldValueProps.key,
											placeholder,
											className: cn(INPUT_CLASSNAMES, 'w-full'),
										}}
										onChangeNumber={value => {
											if (onChange) {
												onChange(value)
											}
										}}
										initOptions={{
											nationalMode: true,
											initialCountry: phone?.country || 'auto',
											formatOnDisplay: true,
											formatAsYouType: true,
											hiddenInput: _telInputName => ({
												phone: `${customFieldValueProps.name}_full`,
											}),
											loadUtils: () =>
												// @ts-expect-error
												import('intl-tel-input/build/js/utils.js'),
											geoIpLookup: (success, failure) => {
												fetch('https://ipapi.co/json')
													.then(resp => resp.json())
													.then(json => {
														success(json.country_code)
													})
													.catch(failure)
											},
										}}
									/>
								) : (
									<input
										{...customFieldValueProps}
										key={customFieldValueProps.key}
										className={cn(INPUT_CLASSNAMES, 'w-full')}
										disabled
									/>
								)}
							</div>
							<InputErrorWrapper>
								<ErrorList errors={errors ?? contactCustomField.value.errors} />
							</InputErrorWrapper>
						</div>
					)
				})
				.with(CustomFieldDataType.MONEY, () => (
					<>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-10">
							<Field
								inputProps={{
									...getInputProps(contactCustomField.value, {
										type: 'number',
									}),
									placeholder,
									value: valueControl.value,
									onChange: e => valueControl.change(e.target.value),
									style,
								}}
								labelProps={{
									htmlFor: contactCustomField.value.id,
									children: hideLabel ? undefined : capitalLabel,
								}}
								errorWrapperClassName="!min-h-0 !p-0"
								key={contactCustomField.value.key}
								loading={loading}
							/>
							<div className="flex items-center gap-x-1 mt-2 md:mt-0">
								{hideLabel ? <EuroIcon className="size-4" /> : null}
								<ComboboxField
									records={currencies}
									inputProps={{
										...getInputProps(contactCustomField.currency, {
											type: 'text',
										}),
										style,
									}}
									labelProps={{
										htmlFor: contactCustomField.currency.id,
										children: hideLabel ? undefined : 'Currency',
									}}
									errors={contactCustomField.currency.errors}
									errorsClassNameWrapper="!min-h-0 !p-0"
									comboBoxProps={{immediate: true}}
									className="!mb-0 w-full"
								/>
							</div>
						</div>
						<InputErrorWrapper>
							<ErrorList errors={errors ?? contactCustomField.value.errors} />
						</InputErrorWrapper>
					</>
				))
				.with(CustomFieldDataType.TEXTLARGE, () => (
					<TextareaField
						textareaProps={{
							...getInputProps(contactCustomField.value, {
								type: customFieldInputType,
								ariaAttributes: false,
							}),
							placeholder,
							value: valueControl.value,
							onChange: e => valueControl.change(e.target.value),
							style,
						}}
						labelProps={{
							children: hideLabel ? undefined : capitalLabel,
							htmlFor: contactCustomField.value.id,
						}}
						errors={errors ?? contactCustomField.value.errors}
						loading={loading}
					/>
				))
				.with(CustomFieldDataType.BOOLEAN, () => (
					<SwitchField
						labelProps={{
							children: hideLabel ? undefined : capitalLabel,
							htmlFor: contactCustomField.value.id,
						}}
						inputProps={{
							...getInputProps(contactCustomField.value, {
								type: customFieldInputType,
								ariaAttributes: false,
							}),
							value: valueControl.value,
							onChange: e => valueControl.change(e.target.value),
							style,
						}}
					/>
				))
				.otherwise(() => (
					<Field
						inputProps={{
							...getInputProps(contactCustomField.value, {
								type: customFieldInputType,
								ariaAttributes: false,
							}),
							placeholder,
							value: valueControl.value,
							onChange: e => valueControl.change(e.target.value),
							style,
						}}
						labelProps={{
							children: hideLabel ? undefined : capitalLabel,
							htmlFor: contactCustomField.value.id,
						}}
						errors={errors ?? contactCustomField.value.errors}
						loading={loading}
					/>
				))}
		</fieldset>
	)
}
