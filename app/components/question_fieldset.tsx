import {
	getFieldsetProps,
	getInputProps,
	type FieldMetadata,
	type FormMetadata,
} from '@conform-to/react'
import {type z} from 'zod'
import {
	type EventFormSchema,
	type QuestionFieldsetSchema,
} from '~/routes/events+/__event-form'
import {CheckboxField, ErrorList, Field} from './forms'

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
		<fieldset {...getFieldsetProps(config)}>
			{existingQuestion ? (
				<input {...getInputProps(questionFields.id, {type: 'hidden'})} />
			) : null}
			<Field
				inputProps={{...getInputProps(questionFields.question, {type: 'text'})}}
				labelProps={{htmlFor: questionFields.question.id, children: 'Question'}}
				errors={questionFields.question.errors}
			/>
			<CheckboxField
				buttonProps={{
					...getInputProps(questionFields.required, {type: 'checkbox'}),
				}}
				labelProps={{htmlFor: questionFields.required.id, children: 'Required'}}
				errors={questionFields.required.errors}
			/>
			<button
				{...form.remove.getButtonProps({name: fields.questions.name, index})}
			>
				Remove
			</button>
			<ErrorList errors={config.errors} id={config.errorId} />
		</fieldset>
	)
}
