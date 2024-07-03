import {
	getFieldsetProps,
	getInputProps,
	type FieldMetadata,
	type FormMetadata,
} from '@conform-to/react'
import {XMarkIcon} from '@heroicons/react/24/outline'
import {capitalCase} from 'change-case'
import {type z} from 'zod'
import {
	type GroupMemberSchema,
	type NewGroupFormSchema,
} from '~/routes/groups+/__group_form'
import {Badge} from './ui/badge'

export function ContactFieldset({
	config,
	form,
	fields,
	index,
}: {
	config: FieldMetadata<z.infer<typeof GroupMemberSchema>>
	form: FormMetadata<z.infer<typeof NewGroupFormSchema>>
	fields: ReturnType<
		FormMetadata<z.infer<typeof NewGroupFormSchema>, string[]>['getFieldset']
	>
	index: number
}) {
	const contactIdFields = config.getFieldset()
	const existingContactId = Boolean(contactIdFields.id.initialValue)

	return (
		<fieldset {...getFieldsetProps(config)}>
			{existingContactId ? (
				<>
					<input
						{...getInputProps(contactIdFields.id, {type: 'hidden'})}
						key={contactIdFields.id.key}
					/>
					<input
						{...getInputProps(contactIdFields.firstName, {type: 'hidden'})}
						key={contactIdFields.firstName.key}
					/>
					<input
						{...getInputProps(contactIdFields.lastName, {type: 'hidden'})}
						key={contactIdFields.lastName.key}
					/>
				</>
			) : null}
			<Badge
				variant="outline"
				className="mr-1"
				onClick={e => e.stopPropagation()}
			>
				{capitalCase(
					`${contactIdFields.firstName.initialValue} ${contactIdFields.lastName.initialValue}`,
				)}
				<button
					{...form.remove.getButtonProps({
						name: fields.members.name,
						index,
					})}
					className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
					onMouseDown={e => {
						e.preventDefault()
						e.stopPropagation()
					}}
				>
					<span className="sr-only">Remove contact</span>
					<XMarkIcon className="h-3 w-3 text-muted-foreground hover:text-foreground" />
				</button>
			</Badge>
		</fieldset>
	)
}
