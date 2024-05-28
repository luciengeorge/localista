import {
	getFieldsetProps,
	getInputProps,
	type FieldMetadata,
	type FormMetadata,
} from '@conform-to/react'
import converter from 'number-to-words'
import {type z} from 'zod'
import {
	type EventFormSchema,
	type QuestionFieldsetSchema,
} from '~/routes/events+/__event_form'
import {CheckboxField, ErrorList, Field} from './forms'
import {CancelIcon} from './icons/cancel_icon'

export function QuestionFieldset({
	config,
	form,
	fields,
	index,
}: {
	config: FieldMetadata<z.infer<typeof QuestionFieldsetSchema>>
	form: FormMetadata<z.infer<typeof EventFormSchema>>
	fields: ReturnType<
		FormMetadata<z.infer<typeof EventFormSchema>, string[]>['getFieldset']
	>
	index: number
}) {
	const questionFields = config.getFieldset()
	const existingQuestion = Boolean(questionFields.id.initialValue)

	return (
		<fieldset {...getFieldsetProps(config)} className="bg-white p-3 rounded-md">
			{existingQuestion ? (
				<input
					{...getInputProps(questionFields.id, {type: 'hidden'})}
					key={questionFields.id.key}
				/>
			) : null}
			<Field
				inputProps={{...getInputProps(questionFields.question, {type: 'text'})}}
				labelProps={{
					htmlFor: questionFields.question.id,
					children: (
						<div className="flex items-center justify-between">
							<span>{converter.toOrdinal(index + 1)} question</span>
							<button
								{...form.remove.getButtonProps({
									name: fields.questions.name,
									index,
								})}
								className="group"
							>
								<div className="sr-only">Delete question number {index}</div>
								<CancelIcon className="text-secondary-950 group-hover:text-primary-600 size-5" />
							</button>
						</div>
					),
				}}
				errors={questionFields.question.errors}
			/>
			<CheckboxField
				buttonProps={{
					...getInputProps(questionFields.required, {type: 'checkbox'}),
				}}
				labelProps={{htmlFor: questionFields.required.id, children: 'Required'}}
				errors={questionFields.required.errors}
			/>
			<ErrorList errors={config.errors} id={config.errorId} />
		</fieldset>
	)
}
