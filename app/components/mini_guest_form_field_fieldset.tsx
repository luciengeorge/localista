import {
	type FieldMetadata,
	type FormMetadata,
	getFieldsetProps,
	useInputControl,
} from '@conform-to/react'
import {Cancel01Icon} from '@hugeicons/react'
import {ContactCoreField, ViewFieldType} from '@prisma/client'
import {capitalCase} from 'change-case'
import converter from 'number-to-words'
import {type z} from 'zod'
import {
	type MiniGuestFormFieldSchema,
	type MiniGuestFormSchema,
	type loader as guestViewLoader,
} from '~/routes/api+/mini_guest_forms+/route'
import {Label} from './label'
import {RadioGroup, RadioGroupItem} from './ui/radio-group'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

interface MiniguestFormFieldFieldsetProps {
	config: FieldMetadata<z.infer<typeof MiniGuestFormFieldSchema>>
	form: FormMetadata<z.infer<typeof MiniGuestFormSchema>>
	fields: ReturnType<
		FormMetadata<z.infer<typeof MiniGuestFormSchema>, string[]>['getFieldset']
	>
	index: number
	customFields: Awaited<ReturnType<typeof guestViewLoader>>['customFields']
}

export function MiniguestFormFieldFieldset({
	config,
	form,
	fields,
	index,
	customFields,
}: MiniguestFormFieldFieldsetProps) {
	const fieldset = config.getFieldset()
	const fieldTypeControl = useInputControl(fieldset.fieldType)
	const coreFieldControl = useInputControl(fieldset.coreField)
	const customFieldControl = useInputControl(fieldset.customFieldId)

	const existingCoreFieldNames = fields.fields
		.getFieldList()
		.filter(f => f.getFieldset().coreField.value !== undefined)
		.map(f => f.getFieldset().coreField.value) as string[]

	const existingCustomFieldIds = fields.fields
		.getFieldList()
		.filter(f => f.getFieldset().customFieldId.value !== undefined)
		.map(f => f.getFieldset().customFieldId.value) as string[]

	console.log({coreFields: Object.values(ContactCoreField)})

	return (
		<fieldset {...getFieldsetProps(config)}>
			<div className="flex items-center justify-between">
				<Label>
					<span>{converter.toOrdinal(index + 1)} field</span>
				</Label>
				<button
					{...form.remove.getButtonProps({
						name: fields.fields.name,
						index,
					})}
					className="group"
				>
					<div className="sr-only">Delete field number {index}</div>
					<Cancel01Icon className="text-secondary-950 group-hover:text-primary size-4" />
				</button>
			</div>

			<RadioGroup
				className="mt-2"
				value={fieldTypeControl.value}
				onValueChange={fieldTypeControl.change}
			>
				<div className="flex gap-4">
					<div className="flex items-center space-x-2">
						<RadioGroupItem
							value={ViewFieldType.CORE}
							id={`${config.key}-${ViewFieldType.CORE}`}
						/>
						<Label htmlFor={`${config.key}-${ViewFieldType.CORE}`}>
							Core Field
						</Label>
					</div>
					<div className="flex items-center space-x-2">
						<RadioGroupItem
							value={ViewFieldType.CUSTOM}
							id={`${config.key}-${ViewFieldType.CUSTOM}`}
						/>
						<Label htmlFor={`${config.key}-${ViewFieldType.CUSTOM}`}>
							Custom Field
						</Label>
					</div>
				</div>
			</RadioGroup>

			{fieldTypeControl.value === ViewFieldType.CORE ? (
				<Select
					value={coreFieldControl.value}
					onValueChange={coreFieldControl.change}
				>
					<SelectTrigger className="mt-2">
						<SelectValue placeholder="Select a core field" />
					</SelectTrigger>
					<SelectContent>
						{Object.values(ContactCoreField).map(coreField => (
							<SelectItem
								value={coreField}
								key={coreField}
								locked={
									coreFieldControl.value !== coreField &&
									existingCoreFieldNames.includes(coreField)
								}
							>
								{capitalCase(coreField)}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			) : (
				<Select
					value={customFieldControl.value}
					onValueChange={customFieldControl.change}
				>
					<SelectTrigger className="mt-2">
						<SelectValue placeholder="Select a custom field" />
					</SelectTrigger>
					<SelectContent>
						{customFields.map(customField => (
							<SelectItem
								key={customField.id}
								value={customField.id}
								locked={
									customFieldControl.value !== customField.id &&
									existingCustomFieldIds.includes(customField.id)
								}
							>
								{customField.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			)}
		</fieldset>
	)
}
