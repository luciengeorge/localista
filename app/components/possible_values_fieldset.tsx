import XCrossIcon from "@/components/icons/xcross-icon";
import {
	type CustomFieldPossibleValueSchema,
	type NewCustomFieldSchema,
} from '@/utils/custom-field/schema'
import {
	getFieldsetProps,
	getInputProps,
	type FieldMetadata,
	type FormMetadata,
} from '@conform-to/react'
import converter from 'number-to-words'
import {type z} from 'zod'
import {Field} from './forms'

export function PossibleValuesFieldset({
	config,
	form,
	fields,
	index,
}: {
	config: FieldMetadata<z.input<typeof CustomFieldPossibleValueSchema>>
	form: FormMetadata<z.input<typeof NewCustomFieldSchema>>
	fields: ReturnType<
		FormMetadata<z.input<typeof NewCustomFieldSchema>, string[]>['getFieldset']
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
							<span>{converter.toOrdinal(index + 1)} option</span>
							<button
								{...form.remove.getButtonProps({
									name: customFieldFieldset.possibleValues.name,
									index,
								})}
								className="group"
							>
								<div className="sr-only">Delete question number {index}</div>
								<XCrossIcon className="text-secondary-950 group-hover:text-primary size-4" />
							</button>
						</div>
					),
				}}
				errors={possibleValueFields.value.errors}
			/>
		</fieldset>
	)
}
