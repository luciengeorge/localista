import {
	getFieldsetProps,
	getInputProps,
	type FieldMetadata,
	type FormMetadata,
} from '@conform-to/react'
import {Cancel01Icon} from '@hugeicons/react'
import converter from 'number-to-words'
import {type z} from 'zod'
import {
	type CustomFieldPossibleValueSchema,
	type NewCustomFieldSchema,
} from '~/utils/custom_field/schema'
import {Field} from './forms'

export function PossibleValuesFieldset({
	config,
	form,
	fields,
	index,
}: {
	config: FieldMetadata<z.infer<typeof CustomFieldPossibleValueSchema>>
	form: FormMetadata<z.infer<typeof NewCustomFieldSchema>>
	fields: ReturnType<
		FormMetadata<z.infer<typeof NewCustomFieldSchema>, string[]>['getFieldset']
	>
	index: number
}) {
	const possibleValueFields = config.getFieldset()
	const customFieldFieldset = fields.customFieldData.getFieldset()

	return (
		<fieldset {...getFieldsetProps(config)}>
			<Field
				inputProps={{
					...getInputProps(possibleValueFields.value, {type: 'text'}),
				}}
				labelProps={{
					htmlFor: possibleValueFields.value.id,
					children: (
						<div className="flex items-center justify-between">
							<span>{converter.toOrdinal(index + 1)} value</span>
							<button
								{...form.remove.getButtonProps({
									name: customFieldFieldset.possibleValues.name,
									index,
								})}
								className="group"
							>
								<div className="sr-only">Delete question number {index}</div>
								<Cancel01Icon className="text-secondary-950 group-hover:text-primary-600 size-4" />
							</button>
						</div>
					),
				}}
				errors={possibleValueFields.value.errors}
			/>
		</fieldset>
	)
}
