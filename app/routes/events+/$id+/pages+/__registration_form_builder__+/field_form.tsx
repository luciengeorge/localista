import {InformationCircleIcon} from '@hugeicons/react'
import {useEffect, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {Field, SwitchField} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {Dialog, DialogContent, DialogTitle} from '~/components/ui/dialog'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {type action as createStepAction} from '~/routes/api+/registration_forms+/$id.steps+/route.tsx'

import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	type CustomField,
	type CustomFieldDataType,
	FieldType,
} from '@prisma/client'
import ComboBoxInput from '~/components/ui/combobox_input'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {FieldSchema} from '~/routes/api+/registration_forms+/$id.steps+/$stepId.fields'
import {getCoreFieldDecoratorProps} from '~/utils/contacts/contacts'
import {getCustomFieldTypeDecoratorProps} from '~/utils/custom_field/custom_field'
import {cn} from '~/utils/misc'
import {type loader} from '../route'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>
type FormFieldType = NonNullable<
	LoaderReturnType['form']
>['steps'][number]['fields'][number]

export default function FieldForm({
	open,
	setOpen,
	existingCoreFieldNames,
	existingCustomFieldIds,
	customFields,
	formId,
	formStepId,
	field,
	suggestedCustomFieldId,
	clearSuggestedCustomFieldId,
	openNewcustomFieldForm,
}: {
	open: boolean
	setOpen: (open: boolean) => void
	existingCoreFieldNames: string[]
	existingCustomFieldIds: string[]
	customFields: CustomField[]
	formId: string
	formStepId: string
	field?: FormFieldType
	suggestedCustomFieldId?: string
	clearSuggestedCustomFieldId?: () => void
	openNewcustomFieldForm?: () => void
}) {
	type ContactField = {
		name: string
		label: string
		placeholder: string
		type: FieldType
		customFieldType?: CustomFieldDataType
		customFieldId?: string
	}

	const contactFields: ContactField[] = [
		{
			name: 'firstName',
			label: 'First Name',
			placeholder: 'First Name',
			type: FieldType.CONTACT,
		},
		{
			name: 'lastName',
			label: 'Last Name',
			placeholder: 'Last Name',
			type: FieldType.CONTACT,
		},
		{
			name: 'email',
			label: 'Email',
			placeholder: 'events@localista.club',
			type: FieldType.CONTACT,
		},
		{
			name: 'rsvp',
			label: 'RSVP',
			placeholder: '',
			type: FieldType.RSVP,
		},
		{
			name: 'phone',
			label: 'Phone Number',
			placeholder: 'Enter your phone number',
			type: FieldType.CONTACT,
		},
		{
			name: 'birthdate',
			label: 'Date of Birth',
			placeholder: 'Enter your date of birth',
			type: FieldType.CONTACT,
		},
		{
			name: 'instagramHandle',
			label: 'Instagram Handle',
			placeholder: 'Enter your instagram handle',
			type: FieldType.CONTACT,
		},
	]

	const allContactFields = [
		...contactFields,
		...customFields.map(cf => ({
			name: cf.name,
			label: cf.label,
			placeholder: `Enter your ${cf.label}`,
			type: FieldType.CONTACTCUSTOM,
			customFieldType: cf.datatype,
			customFieldId: cf.id,
		})),
	]

	const [fieldForm, fieldFormFields] = useForm({
		id: `new-field-form`,
		constraint: getZodConstraint(FieldSchema),
		defaultValue: {
			name: field?.name || '',
			type: field?.type || FieldType.CONTACT,
			label: field?.label || '',
			required: field?.required ? 'on' : 'off',
			labelHidden: field?.labelHidden ? 'on' : 'off',
			placeholder: field?.placeholder || '',
			customFieldId: field?.customFieldId,
			customFieldType: field?.customFieldType,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {
				schema: FieldSchema,
			})
		},
	})

	const nameControl = useInputControl(fieldFormFields.name)
	const typeControl = useInputControl(fieldFormFields.type)
	const labelControl = useInputControl(fieldFormFields.label)
	const placeholderControl = useInputControl(fieldFormFields.placeholder)
	const requiredControl = useInputControl(fieldFormFields.required)
	const labelHiddenControl = useInputControl(fieldFormFields.labelHidden)
	const customFieldIdControl = useInputControl(fieldFormFields.customFieldId)
	const customFieldTypeControl = useInputControl(
		fieldFormFields.customFieldType,
	)

	useEffect(() => {
		if (field) {
			nameControl.change(field.name)
			typeControl.change(field.type)
			labelControl.change(field.label)
			placeholderControl.change(field.placeholder ?? undefined)
			requiredControl.change(field.required ? 'on' : 'off')
			labelHiddenControl.change(field.labelHidden ? 'on' : 'off')
			customFieldIdControl.change(field.customFieldId ?? undefined)
			customFieldTypeControl.change(field.customFieldType ?? undefined)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [field])

	useEffect(() => {
		if (suggestedCustomFieldId) {
			const matchedCustomField = customFields.find(
				cf => cf.id === suggestedCustomFieldId,
			)
			if (matchedCustomField) {
				nameControl.change(matchedCustomField.name)
				labelControl.change(matchedCustomField.label)
				customFieldIdControl.change(matchedCustomField.id)
				customFieldTypeControl.change(matchedCustomField.datatype)
				typeControl.change(FieldType.CONTACTCUSTOM)
				clearSuggestedCustomFieldId?.()
			}
		}

		return () => clearSuggestedCustomFieldId?.()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [suggestedCustomFieldId, customFields])

	function resetForm() {
		nameControl.change('')
		typeControl.change(FieldType.CONTACT)
		labelControl.change('')
		placeholderControl.change('')
		requiredControl.change('off')
		labelHiddenControl.change('off')
		customFieldIdControl.change(undefined)
		customFieldTypeControl.change(undefined)
	}

	useEffect(() => {
		if (!open) {
			resetForm()
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open])

	const createEditFieldFetcher = useAsyncFetcher<typeof createStepAction>()
	const createEditFormRef = useRef<HTMLFormElement | null>(null)

	async function createEditField() {
		if (createEditFieldFetcher.state === 'idle' && createEditFormRef.current) {
			const data = await createEditFieldFetcher.submit(
				createEditFormRef.current,
			)
			if (data?.status === 'success') {
				resetForm()
				setOpen(false)
			}
		}
	}
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent
				aria-description={`${field ? 'Edit ' : 'Add '} question form`}
			>
				<DialogTitle>{field ? 'Edit ' : 'Add a '} question</DialogTitle>
				<createEditFieldFetcher.Form
					ref={createEditFormRef}
					action={`/api/registration_forms/${formId}/steps/${formStepId}/fields${field ? `/${field.id}/edit` : ''}`}
					method="POST"
					{...getFormProps(fieldForm)}
				>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<div className={cn({hidden: field})}>
						<input
							value={typeControl.value}
							{...getInputProps(fieldFormFields.type, {type: 'hidden'})}
						/>
						<input
							value={customFieldIdControl.value}
							{...getInputProps(fieldFormFields.customFieldId, {
								type: 'hidden',
							})}
						/>
						<input
							value={customFieldTypeControl.value}
							{...getInputProps(fieldFormFields.customFieldType, {
								type: 'hidden',
							})}
						/>
						<ComboBoxInput
							label="Field"
							placeholder="Select a field"
							searchPlaceholder="Search for a field from your CRM"
							value={
								allContactFields.find(f => f.name === nameControl.value)?.label
							}
							onValueChange={newLabel => {
								nameControl.change(
									allContactFields.find(f => f.label === newLabel)?.name,
								)
								labelControl.change(newLabel)
								const matchedCustomField = allContactFields.find(
									f =>
										f.label === newLabel && f.type === FieldType.CONTACTCUSTOM,
								)
								if (matchedCustomField) {
									customFieldIdControl.change(matchedCustomField.customFieldId)
									customFieldTypeControl.change(
										matchedCustomField.customFieldType,
									)
									typeControl.change(FieldType.CONTACTCUSTOM)
								}
							}}
							options={allContactFields.map(f => ({
								value: f.label,
								group:
									f.type === FieldType.CONTACTCUSTOM ? 'Your fields' : 'Basic',
								badge: f.customFieldType
									? getCustomFieldTypeDecoratorProps(f.customFieldType)
									: getCoreFieldDecoratorProps(f.name),
								locked:
									existingCoreFieldNames.includes(f.name) ||
									existingCustomFieldIds.includes(f.customFieldId ?? ''),
							}))}
							optionNoun="field"
							inputProps={getInputProps(fieldFormFields.name, {type: 'hidden'})}
						/>
						{openNewcustomFieldForm ? (
							<p className="mb-4 -mt-4">
								Can't find a field that works?{' '}
								<button
									type="button"
									className="text-primary hover:opacity-75"
									onClick={() => {
										openNewcustomFieldForm()
										setOpen(false)
									}}
								>
									Add a new field to your CRM
								</button>
							</p>
						) : null}
					</div>
					<div className="flex gap-x-4 items-start">
						<Field
							className="flex-1"
							labelProps={{children: 'Label'}}
							inputProps={{
								name: 'label',
								value: labelControl.value,
								onChange: e => {
									labelControl.change(e.target.value)
									if (e.target.value !== '') {
										labelHiddenControl.change('off')
									}
								},
							}}
							errors={fieldFormFields.label.errors}
						/>
						<Field
							className="flex-1"
							labelProps={{children: 'Placeholder'}}
							inputProps={{
								name: 'placeholder',
								value: placeholderControl.value,
								onChange: e => {
									placeholderControl.change(e.target.value)
									if (e.target.value === '') {
										labelHiddenControl.change('off')
									}
								},
							}}
							errors={fieldFormFields.placeholder.errors}
						/>
					</div>
					<div className="flex gap-x-4 items-start">
						<div className="flex flex-1 flex-col mb-4">
							<SwitchField
								inputProps={getInputProps(fieldFormFields.required, {
									type: 'hidden',
								})}
								labelProps={{children: 'Required'}}
								value={requiredControl.value as 'on' | 'off'}
								onValueChange={requiredControl.change}
							/>
						</div>

						<div className="flex flex-1 flex-col mb-4">
							<div className="flex items-center gap-x-2">
								<SwitchField
									inputProps={getInputProps(fieldFormFields.labelHidden, {
										type: 'hidden',
									})}
									labelProps={{children: 'Hide Label'}}
									value={labelHiddenControl.value as 'on' | 'off'}
									onValueChange={labelHiddenControl.change}
									disabled={!placeholderControl.value}
								/>
								{!placeholderControl.value ? (
									<Tooltip>
										<TooltipTrigger>
											<InformationCircleIcon className="text-destructive size-4" />
										</TooltipTrigger>
										<TooltipContent>
											Can't hide label if placeholder is empty
										</TooltipContent>
									</Tooltip>
								) : (
									''
								)}
							</div>
						</div>
					</div>
					<Button
						type="button"
						disabled={createEditFieldFetcher.state !== 'idle'}
						onClick={createEditField}
					>
						{field ? 'Save' : 'Add'}
					</Button>
				</createEditFieldFetcher.Form>
			</DialogContent>
		</Dialog>
	)
}
