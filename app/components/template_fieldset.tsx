import {
	getFieldsetProps,
	getInputProps,
	getTextareaProps,
	type FieldMetadata,
} from '@conform-to/react'
import {capitalCase} from 'change-case'
import {type z} from 'zod'
import {type TemplateSchema} from '~/routes/events+/$id_+/templates+/$slug'
import {TextareaField} from './forms'

export function TemplateFieldset({
	config,
}: {
	config: FieldMetadata<z.infer<typeof TemplateSchema>>
}) {
	const template = config.getFieldset()
	const idProps = getInputProps(template.id, {type: 'hidden'})
	const typeProps = getInputProps(template.type, {type: 'hidden'})
	const channelProps = getInputProps(template.channel, {type: 'hidden'})
	const eventIdProps = getInputProps(template.eventId, {type: 'hidden'})

	return (
		<fieldset {...getFieldsetProps(config)}>
			{template.id.initialValue ? (
				<input {...idProps} key={idProps.key} />
			) : null}
			<input {...typeProps} key={typeProps.key} />
			<input {...channelProps} key={channelProps.key} />
			<input {...eventIdProps} key={eventIdProps.key} />
			<TextareaField
				textareaProps={{
					...getTextareaProps(template.body),
					className: 'resize-none',
				}}
				labelProps={{
					htmlFor: template.body.id,
					children: template.type.initialValue
						? capitalCase(`${template.type.initialValue} template`)
						: capitalCase('template'),
				}}
			/>
		</fieldset>
	)
}
