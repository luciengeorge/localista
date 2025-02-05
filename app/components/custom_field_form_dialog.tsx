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
import {useCallback, useRef} from 'react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as customFieldAction} from '~/routes/customFields+/index'
import {NewCustomFieldSchema} from '~/utils/custom_field/schema'
import {currencies, useIsPending} from '~/utils/misc'
import {
	getCustomFieldInputType,
	getCustomFieldTypeDecoratorProps,
} from '../utils/custom_field/custom_field'
import {ComboboxField, ErrorList, Field, Form} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {PhoneInput} from './phone_input'
import {PossibleValuesFieldset} from './possible_values_fieldset'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import ComboBoxInput, {type ComboBoxOption} from './ui/combobox_input'
import {Label} from './ui/label'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
} from './ui/responsive-dialog'

export function CustomFieldFormDialog({
	open,
	setOpen,
	onCancelSubmit,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
	onCancelSubmit?: (newCustomFieldId?: string) => void
}) {
	const formRef = useRef<HTMLFormElement>(null)
	const fetcher = useAsyncFetcher<typeof customFieldAction>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(NewCustomFieldSchema),
		lastResult: fetcher?.data?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: NewCustomFieldSchema})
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
	const isPending = useIsPending()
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

	async function submit(e: React.MouseEvent<HTMLButtonElement>) {
		e.preventDefault()
		const data = await fetcher.submit(formRef.current)
		if (fetcher.state === 'idle' && formRef.current) {
			if (data?.status === 'success') {
				setOpen(false)
				onCancelSubmit?.(data?.customFieldId)
			}
		}
	}

	return (
		<ResponsiveDialog open={open} onOpenChange={setOpen}>
			<ResponsiveDialogContent>
				<div className="sm:flex sm:items-center mt-4">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<ColumnInsertIcon
							className="size-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					<div className="text-center sm:ml-4 sm:mt-0 sm:text-left">
						<ResponsiveDialogHeader>
							<ResponsiveDialogTitle>
								Add a column to your contacts
							</ResponsiveDialogTitle>
							<ResponsiveDialogDescription>
								Add a new column to your contacts to capture more information.
							</ResponsiveDialogDescription>
						</ResponsiveDialogHeader>
					</div>
				</div>
				<Form
					{...getFormProps(form)}
					ref={formRef}
					method="POST"
					action="/customFields"
				>
					<Field
						inputProps={{...getInputProps(fields.name, {type: 'text'})}}
						labelProps={{children: 'Name', htmlFor: fields.name.id}}
						errors={fields.name.errors}
					/>
					<Label required>Field Type</Label>
					<ComboBoxInput
						label="Field Type"
						value={datatypeField.value}
						onValueChange={onDataTypeChange}
						options={availableTypesAsComboboxOptions}
						hideLabel
					/>
					<InputErrorWrapper>
						<ErrorList errors={fields.datatype.errors} />
					</InputErrorWrapper>
					<fieldset {...getFieldsetProps(fields.customFieldData)}>
						{match(datatypeField.value)
							.with(
								CustomFieldDataType.SELECT,
								CustomFieldDataType.MULTICHOICE,
								() => (
									<>
										<span className="text-muted-foreground italic">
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
										<div className="flex justify-end">
											<Button
												variant="link"
												className="mb-3"
												{...form.insert.getButtonProps({
													name: customFieldFieldset.possibleValues.name,
												})}
											>
												Add another value
												<PlusSignCircleIcon className="size-4" />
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
												children: 'Default Value (optional)',
												htmlFor: customFieldFieldset.value.id,
											}}
											errors={customFieldFieldset.value.errors}
										/>
									</>
								),
							)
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
												ariaAttributes: false,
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
						<ErrorList errors={fields.customFieldData.errors} />
					</fieldset>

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
						<Button onClick={submit} disabled={isPending}>
							<span>Add </span> <Spinner active={isLoading} />
						</Button>
					</div>
				</Form>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
