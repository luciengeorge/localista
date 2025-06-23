import {useHydrated} from '@/hooks/use-hydrated'
import {type action as customFieldAction} from '@/routes/customFields+/index'
import {NewCustomFieldSchema} from '@/utils/custom-field/schema'
import {cn, getParsedPhoneNumber} from '@/utils/misc/misc'
import {
	getFieldsetProps,
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ColumnInsertIcon, PlusSignCircleIcon} from '@hugeicons/react'
import {CustomFieldDataType} from '@prisma/client'
import {currencies} from 'currencies.json'
import IntlTelInput from 'intl-tel-input/react'
import {useCallback, useEffect} from 'react'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {
	getCustomFieldInputType,
	getCustomFieldTypeDecoratorProps,
} from '../utils/custom-field/custom_field'
import {ComboboxField, ErrorList, Field} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {PossibleValuesFieldset} from './possible_values_fieldset'
import {Button} from './ui/button'
import ComboBoxInput, {type ComboBoxOption} from './ui/combobox-input'
import {INPUT_CLASSNAMES} from './ui/input'
import {Label} from './ui/label'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
} from './ui/responsive-dialog'
import {ScrollArea} from './ui/scroll-area'

export function CustomFieldFormDialog({
	open,
	setOpen,
	onCancelSubmit,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
	onCancelSubmit?: (newCustomFieldId?: string) => void
}) {
	const isHydrated = useHydrated()
	const fetcher = useFetcher<typeof customFieldAction>()
	const [form, fields] = useForm({
		id: 'custom-field-form',
		constraint: getZodConstraint(NewCustomFieldSchema),
		lastResult:
			fetcher?.data?.status === 'error' ? fetcher.data.result : undefined,
		onValidate({formData}) {
			return parseWithZod(formData, {
				schema: NewCustomFieldSchema,
			})
		},
		defaultValue: {
			customFieldData: {
				possibleValues: [{value: ''}],
			},
		},
	})

	const customFieldFieldset = fields.customFieldData.getFieldset()
	const possibleValuesField = customFieldFieldset.possibleValues.getFieldList()
	const datatypeField = useInputControl(fields.datatype)
	const defaultDataField = useInputControl(customFieldFieldset.value)
	const fieldsetDatatype = useInputControl(customFieldFieldset.datatype)
	const availableTypes = Object.keys(
		CustomFieldDataType,
	) as CustomFieldDataType[]
	const availableTypesAsComboboxOptions: ComboBoxOption[] = availableTypes.map(
		type => ({
			value: type,
			label: getCustomFieldTypeDecoratorProps(type).label,
			labelClassName:
				getCustomFieldTypeDecoratorProps(type).className +
				' px-2 py-px rounded-sm',
		}),
	)
	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)
	const defaultDataInputType = getCustomFieldInputType(
		datatypeField.value as CustomFieldDataType,
	)
	const onDataTypeChange = useCallback(
		(value: string | undefined) => {
			fieldsetDatatype.change(value)
			datatypeField.change(value)
		},
		[datatypeField, fieldsetDatatype],
	)

	useEffect(() => {
		if (fetcher.state === 'idle' && fetcher.data?.status === 'success') {
			setOpen(false)
			onCancelSubmit?.(fetcher.data?.customFieldId)
			fetcher.submit('/api/fetcher/reset')
		}
	}, [fetcher, setOpen, onCancelSubmit])

	return (
		<ResponsiveDialog open={open} onOpenChange={setOpen}>
			<ResponsiveDialogContent className="h-full">
				<fetcher.Form
					{...getFormProps(form)}
					method="POST"
					action="/customFields"
					className="flex h-full flex-col"
				>
					<div className="mt-4 sm:flex sm:items-center">
						<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
							<ColumnInsertIcon
								className="size-6 text-primary"
								aria-hidden="true"
							/>
						</div>
						<div className="text-center sm:ml-4 sm:mt-0 sm:text-left">
							<ResponsiveDialogHeader>
								<ResponsiveDialogTitle>
									Add a new question
								</ResponsiveDialogTitle>
								<ResponsiveDialogDescription>
									Add a new question to your CRM to be able to use in your
									forms.
								</ResponsiveDialogDescription>
							</ResponsiveDialogHeader>
						</div>
					</div>
					<ScrollArea className="grow">
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<Field
							inputProps={{
								...getInputProps(fields.name, {type: 'text'}),
								placeholder: 'Question Name',
							}}
							labelProps={{children: '', htmlFor: fields.name.id}}
							errors={fields.name.errors}
						/>
						<Label required>Question Type</Label>
						<input
							{...getInputProps(fields.datatype, {type: 'hidden'})}
							value={datatypeField.value}
						/>
						<ComboBoxInput
							label="Field Type"
							value={datatypeField.value}
							onValueChange={onDataTypeChange}
							options={availableTypesAsComboboxOptions}
							hideLabel
							errors={fields.datatype.errors}
						/>
						<fieldset {...getFieldsetProps(fields.customFieldData)}>
							{match(datatypeField.value)
								.with(
									CustomFieldDataType.SELECT,
									CustomFieldDataType.MULTICHOICE,
									() => (
										<>
											<span className="italic text-muted-foreground">
												Enter all possible{' '}
												{datatypeField.value === 'SELECT'
													? 'dropdown'
													: 'multiple choice'}{' '}
												options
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
											<ErrorList
												errors={customFieldFieldset.possibleValues.errors}
											/>
											<div className="flex justify-end">
												<Button
													variant="link"
													size="xs"
													className="mb-3"
													{...form.insert.getButtonProps({
														name: customFieldFieldset.possibleValues.name,
													})}
												>
													Add {possibleValuesField.length > 0 ? 'another' : ''}{' '}
													option
													<PlusSignCircleIcon className="size-4 text-primary" />
												</Button>
											</div>
											<Field
												inputProps={{
													...getInputProps(customFieldFieldset.value, {
														type: defaultDataInputType,
														ariaAttributes: false,
													}),
												}}
												labelProps={{
													children: 'Default Value',
													optional: true,
													htmlFor: customFieldFieldset.value.id,
												}}
												errors={customFieldFieldset.value.errors}
											/>
										</>
									),
								)
								.with(CustomFieldDataType.PHONE, () => {
									const phone = getParsedPhoneNumber(defaultDataField.value)
									const inputProps = getInputProps(customFieldFieldset.value, {
										type: 'text',
									})
									return (
										<div className="w-full">
											<Label htmlFor={customFieldFieldset.value.id} optional>
												Default Value
											</Label>
											<div className="mt-2 [&>.iti]:w-full">
												{isHydrated ? (
													<IntlTelInput
														initialValue={phone?.number}
														inputProps={{
															...inputProps,
															className: cn(INPUT_CLASSNAMES, 'w-full'),
														}}
														initOptions={{
															nationalMode: true,
															initialCountry: phone?.country || 'auto',
															formatOnDisplay: true,
															formatAsYouType: true,
															hiddenInput: _telInputName => ({
																phone: `${inputProps.name}_full`,
															}),
															loadUtils: () =>
																// @ts-expect-error - this is a dynamic import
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
														{...inputProps}
														className={cn(INPUT_CLASSNAMES, 'w-full')}
														disabled
													/>
												)}
											</div>
											<InputErrorWrapper>
												<ErrorList errors={customFieldFieldset.value.errors} />
											</InputErrorWrapper>
										</div>
									)
								})
								.with(CustomFieldDataType.MONEY, () => (
									<>
										<div className="mb-2 grid grid-cols-2 gap-3">
											<Field
												inputProps={{
													...getInputProps(customFieldFieldset.value, {
														type: 'number',
													}),
												}}
												labelProps={{
													htmlFor: customFieldFieldset.value.id,
													children: 'Default Value',
													optional: true,
												}}
												errors={customFieldFieldset.value.errors}
												errorWrapperClassName="!min-h-0 !p-0"
											/>
											<ComboboxField
												records={currencies.map(currency => ({
													id: currency.code,
													value: currency.code,
													name: currency.name,
												}))}
												inputProps={{
													...getInputProps(customFieldFieldset.currency, {
														type: 'text',
													}),
													placeholder: 'Select a currency',
												}}
												labelProps={{
													htmlFor: customFieldFieldset.currency.id,
													children: 'Currency',
													optional: true,
												}}
												errors={customFieldFieldset.currency.errors}
												errorsClassNameWrapper="!min-h-0 !p-0"
											/>
										</div>
									</>
								))
								.otherwise(() => {
									return (
										<Field
											inputProps={{
												...getInputProps(customFieldFieldset.value, {
													type: defaultDataInputType,
													ariaAttributes: false,
												}),
											}}
											labelProps={{
												children: 'Default Value',
												optional: true,
												htmlFor: customFieldFieldset.value.id,
											}}
											errors={customFieldFieldset.value.errors}
										/>
									)
								})}
							<ErrorList
								errors={fields.customFieldData.errors}
								className="mb-4"
							/>
						</fieldset>
					</ScrollArea>
					<div>
						<ErrorList errors={form.errors} />
						<div className="flex items-center justify-end gap-3">
							<Button
								type="button"
								variant="default"
								onClick={() => {
									setOpen(false)
									onCancelSubmit?.()
								}}
							>
								Cancel
							</Button>
							<Button disabled={isPending} loading={isLoading}>
								Add
							</Button>
						</div>
					</div>
				</fetcher.Form>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
