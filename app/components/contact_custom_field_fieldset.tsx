import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {Tick02Icon, UnfoldMoreIcon} from '@hugeicons/react'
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
import NewValueForm from './contact_custom_field_new_value'
import {ComboboxField, ErrorList, Field} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Label} from './label'
import {PhoneInput} from './phone_input'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from './ui/command'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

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
		valueControl.change(newValue)
	}
	const customField = customFields?.find(
		cf => cf.id === customFieldFieldset.id.initialValue,
	)

	const [selectQuery, setSelectQuery] = useState('')
	const filteredPossibleValues = possibleValues.filter(
		pv =>
			pv.initialValue?.value &&
			pv.initialValue?.value.toLowerCase().includes(selectQuery.toLowerCase()),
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
						<Label>{capitalLabel}</Label>
						<Popover>
							<PopoverTrigger className="w-full mt-2" asChild>
								<Button
									variant="default"
									role="combobox"
									className="flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-border bg-accent px-3 py-2 hover:text-primary text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1"
								>
									{valueControl.value ?? `Select the ${capitalLabel}`}
									{loading ? (
										<Spinner active={true} className="size-4 text-primary" />
									) : (
										<UnfoldMoreIcon className="size-4 opacity-50" />
									)}
								</Button>
							</PopoverTrigger>
							<PopoverContent
								className="!max-w-none w-[--radix-popover-trigger-width] max-h-[--radix-popover-content-available-height]"
								align="start"
							>
								<Command shouldFilter={false} value={valueControl.value}>
									<CommandInput
										placeholder="Search for an option"
										onValueChange={value => setSelectQuery(value)}
									/>
									<CommandList className="pb-0">
										{filteredPossibleValues.length === 0 ? (
											<CommandEmpty>No options found.</CommandEmpty>
										) : null}
										<CommandGroup>
											{filteredPossibleValues.map(possibleValue => (
												<CommandItem
													key={possibleValue.key}
													value={possibleValue.initialValue?.value}
													onSelect={() =>
														valueControl.change(
															possibleValue.initialValue?.value,
														)
													}
												>
													<Tick02Icon
														className={cn(
															'mr-2 h-4 w-4',
															valueControl.value ===
																possibleValue.initialValue?.value
																? 'opacity-100'
																: 'opacity-0',
														)}
													/>
													{possibleValue.initialValue?.value}
												</CommandItem>
											))}
											{newPossibleValues.map(newValue => (
												<CommandItem
													key={newValue}
													value={newValue}
													onSelect={() => valueControl.change(newValue)}
												>
													<Tick02Icon
														className={cn(
															'mr-2 h-4 w-4',
															valueControl.value === newValue
																? 'opacity-100'
																: 'opacity-0',
														)}
													/>
													{capitalCase(newValue)}
												</CommandItem>
											))}
											{customFieldFieldset.id.initialValue ? (
												<NewValueForm
													customFieldId={customFieldFieldset.id.initialValue}
													announceNewValue={addNewValueToSelectOptions}
												/>
											) : null}
										</CommandGroup>
									</CommandList>
								</Command>
							</PopoverContent>
						</Popover>

						<InputErrorWrapper>
							<ErrorList errors={contactCustomField.value.errors} />
						</InputErrorWrapper>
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
