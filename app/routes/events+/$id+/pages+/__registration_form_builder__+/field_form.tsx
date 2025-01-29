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
import {type CustomField, CustomFieldDataType, FieldType} from '@prisma/client'
import ComboBoxInput from '~/components/ui/combobox_input'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {NewFieldSchema} from '~/routes/api+/registration_forms+/$id.steps+/$stepId.fields'
import {cn} from '~/utils/misc'
import {type loader} from '../route'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>
type FormFieldType = NonNullable<
	LoaderReturnType['form']
>['steps'][number]['fields'][number]

function getBadgePropsForCustomFieldDataType({
	coreFieldName,
	customFieldDataType,
}: {
	coreFieldName?: string
	customFieldDataType?: CustomFieldDataType
}) {
	if (coreFieldName) {
		switch (coreFieldName) {
			case 'firstName':
				return {title: 'Text', className: 'bg-gray-200 text-gray-800'}
			case 'lastName':
				return {title: 'Text', className: 'bg-gray-200 text-gray-800'}
			case 'email':
				return {title: 'Email', className: 'bg-blue-200 text-blue-800'}
			case 'rsvp':
				return {title: 'RSVP', className: 'bg-green-200 text-green-800'}
			case 'phone':
				return {
					title: 'Phone',
					className: 'bg-indigo-200 text-indigo-800',
				}
			case 'birthdate':
				return {title: 'Date', className: 'bg-orange-200 text-orange-800'}
			case 'instagramHandle':
				return {title: 'Social', className: 'bg-purple-200 text-purple-800'}
		}
	} else if (customFieldDataType) {
		switch (customFieldDataType) {
			case CustomFieldDataType.MONEY:
				return {title: 'Currency', className: 'bg-green-200 text-green-800'}
			case CustomFieldDataType.DATETIME:
				return {title: 'Date', className: 'bg-orange-200 text-orange-800'}
			case CustomFieldDataType.EMAIL:
				return {title: 'Email', className: 'bg-blue-200 text-blue-800'}
			case CustomFieldDataType.NUMBER:
				return {title: 'Number', className: 'bg-purple-200 text-purple-800'}
			case CustomFieldDataType.PHONE:
				return {title: 'Phone', className: 'bg-indigo-200 text-indigo-800'}
			case CustomFieldDataType.SELECT:
				return {title: 'Select', className: 'bg-pink-200 text-pink-800'}
			case CustomFieldDataType.TEXT:
				return {title: 'Text', className: 'bg-gray-200 text-gray-800'}
			case CustomFieldDataType.URL:
				return {title: 'URL', className: 'bg-cyan-200 text-cyan-800'}
			case CustomFieldDataType.BOOLEAN:
				return {title: 'Toggle', className: 'bg-teal-200 text-teal-800'}
		}
	}

	return {title: 'Unknown', className: 'bg-gray-300 text-gray-900'}
}

export default function FieldForm({
	open,
	setOpen,
	existingCoreFieldNames,
	existingCustomFieldIds,
	customFields,
	formId,
	formStepId,
	field,
}: {
	open: boolean
	setOpen: (open: boolean) => void
	existingCoreFieldNames: string[]
	existingCustomFieldIds: string[]
	customFields: CustomField[]
	formId: string
	formStepId: string
	field?: FormFieldType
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

	const availableContactFields = [
		...contactFields.filter(
			field => !existingCoreFieldNames.includes(field.name),
		),
		...customFields
			.filter(cf => !existingCustomFieldIds.includes(cf.id))
			.map(cf => ({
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
		constraint: getZodConstraint(NewFieldSchema),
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
				schema: NewFieldSchema,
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
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [field])

	const createEditFieldFetcher = useAsyncFetcher<typeof createStepAction>()
	const createEditFormRef = useRef<HTMLFormElement | null>(null)

	async function createEditField() {
		if (createEditFieldFetcher.state === 'idle' && createEditFormRef.current) {
			const data = await createEditFieldFetcher.submit(
				createEditFormRef.current,
			)
			if (data?.status === 'success') {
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
								availableContactFields.find(f => f.name === nameControl.value)
									?.label
							}
							onValueChange={newLabel => {
								nameControl.change(
									availableContactFields.find(f => f.label === newLabel)?.name,
								)
								labelControl.change(newLabel)
								const matchedCustomField = availableContactFields.find(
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
							options={availableContactFields.map(f => ({
								value: f.label,
								group: f.type === FieldType.CONTACTCUSTOM ? 'Custom' : 'Core',
								badge: f.customFieldType
									? getBadgePropsForCustomFieldDataType({
											customFieldDataType: f.customFieldType,
										})
									: getBadgePropsForCustomFieldDataType({
											coreFieldName: f.name,
										}),
							}))}
							optionNoun="field"
							inputProps={getInputProps(fieldFormFields.name, {type: 'hidden'})}
						/>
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
