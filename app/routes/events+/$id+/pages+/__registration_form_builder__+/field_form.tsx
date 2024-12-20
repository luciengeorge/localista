import {InformationCircleIcon} from '@hugeicons/react'
import {useEffect, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {ErrorList, Field, SwitchField} from '~/components/forms'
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
import {FieldType} from '@prisma/client'
import {Label} from '~/components/label'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {FormFieldSchema} from '~/routes/api+/registration_forms+/$id.steps+/$stepId.fields'
import {cn} from '~/utils/misc'
import {type loader} from '../route'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>
type FormFieldType = NonNullable<
	LoaderReturnType['form']
>['steps'][number]['fields'][number]

export default function FieldForm({
	open,
	setOpen,
	existingFieldNames,
	formId,
	formStepId,
	field,
}: {
	open: boolean
	setOpen: (open: boolean) => void
	existingFieldNames: string[]
	formId: string
	formStepId: string
	field?: FormFieldType
}) {
	type ContactField = {
		name: string
		label: string
		placeholder: string
		type: FieldType
	}

	// ? TODO move to a content file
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

	const availableContactFields = contactFields.filter(
		field => !existingFieldNames.includes(field.name),
	)

	const [fieldForm, fieldFormFields] = useForm({
		id: `new-field-form`,
		constraint: getZodConstraint(FormFieldSchema),
		defaultValue: {
			name: field?.name || '',
			type: field?.type || FieldType.CONTACT,
			label: field?.label || '',
			required: field?.required ? 'on' : 'off',
			labelHidden: field?.labelHidden ? 'on' : 'off',
			placeholder: field?.placeholder || '',
		},
		onValidate({formData}) {
			return parseWithZod(formData, {
				schema: FormFieldSchema,
			})
		},
	})

	const nameControl = useInputControl(fieldFormFields.name)
	const typeControl = useInputControl(fieldFormFields.type)
	const labelControl = useInputControl(fieldFormFields.label)
	const placeholderControl = useInputControl(fieldFormFields.placeholder)
	const requiredControl = useInputControl(fieldFormFields.required)
	const labelHiddenControl = useInputControl(fieldFormFields.labelHidden)

	useEffect(() => {
		if (field) {
			nameControl.change(field.name)
			typeControl.change(field.type)
			labelControl.change(field.label)
			placeholderControl.change(field.placeholder ?? undefined)
			requiredControl.change(field.required ? 'on' : 'off')
			labelHiddenControl.change(field.labelHidden ? 'on' : 'off')
		}
	}, [
		field,
		labelControl,
		labelHiddenControl,
		nameControl,
		placeholderControl,
		requiredControl,
		typeControl,
	])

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
				aria-description={`${field ? 'Edit ' : 'Add '} field form`}
			>
				<DialogTitle>{field ? 'Edit ' : 'Add a new '} field</DialogTitle>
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
							value={nameControl.value}
							{...getInputProps(fieldFormFields.name, {type: 'hidden'})}
						/>
						<input
							value={typeControl.value}
							{...getInputProps(fieldFormFields.type, {type: 'hidden'})}
						/>
						<div className="mb-4">
							<Label htmlFor="name">Field</Label>
							<div className="mt-2">
								<Select
									value={nameControl.value}
									defaultValue={nameControl.value}
									onValueChange={newValue => {
										const contactField = contactFields.find(
											field => field.name === newValue,
										)
										if (contactField) {
											nameControl.change(newValue)
											labelControl.change(
												contactFields.find(field => field.name === newValue)!
													.label,
											)
											placeholderControl.change(
												contactFields.find(field => field.name === newValue)!
													.placeholder,
											)
											labelHiddenControl.change('off')
										}
									}}
								>
									<SelectTrigger>
										<SelectValue placeholder="Choose a field to add" />
									</SelectTrigger>
									<SelectContent>
										{availableContactFields.map(field => (
											<SelectItem
												key={field.name}
												value={field.name}
												className="text-secondary-950 group"
											>
												{field.label}
											</SelectItem>
										))}
										{availableContactFields.length === 0 ? (
											<p>No more fields left to add!</p>
										) : null}
									</SelectContent>
								</Select>
							</div>
							<ErrorList errors={fieldFormFields.type.errors} />
						</div>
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
								onValueChange={value => requiredControl.change(value)}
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
									onValueChange={value => labelHiddenControl.change(value)}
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
