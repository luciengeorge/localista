import {
	getInputProps,
	getTextareaProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import autosize from 'autosize'
import {capitalCase} from 'change-case'
import * as linkify from 'linkifyjs'
import {useEffect, useRef, useState} from 'react'
import {type z} from 'zod'
import {useSupportedCss} from '~/hooks/use-supported-css'
import {} from '~/routes/events+/$id+/communication+/$slug'
import {
	SAMPLE_DATA,
	type TemplateFormSchema,
} from '~/utils/events/campaigns/templates/schemas'
import {Mustache} from '~/utils/misc/mustache'
import {TextAreaField} from './forms'
import {InstagramScreen} from './instagram_screen'
import {Phone} from './phone'

export type LinkType = {
	type: string
	value: string
	isLink: boolean
	href: string
	start: number
	end: number
}

export function InstagramTemplateFieldset({
	fields,
}: {
	fields: ReturnType<
		FieldMetadata<z.infer<typeof TemplateFormSchema>>['getFieldset']
	>
}) {
	const typeProps = getInputProps(fields.type, {type: 'hidden'})
	const channelProps = getInputProps(fields.channel, {type: 'hidden'})
	const eventIdProps = getInputProps(fields.eventId, {type: 'hidden'})
	const label = fields.type.initialValue
		? capitalCase(`${fields.type.initialValue} template`)
		: capitalCase('template')

	const body = useInputControl(fields.body)
	const isFieldSizingSupported = useSupportedCss('field-sizing:content')
	const textareaRef = useRef<HTMLTextAreaElement>(null)
	const [links, setLinks] = useState<LinkType[]>([])
	const containerRef = useRef<HTMLDivElement>(null)
	const [message, setMessage] = useState(body.value || '')

	useEffect(() => {
		if (isFieldSizingSupported || !textareaRef.current) return

		autosize(textareaRef.current)
	}, [isFieldSizingSupported])

	useEffect(() => {
		try {
			const rendered = Mustache.render(body.value || '', SAMPLE_DATA)
			setMessage(rendered)
			setLinks(linkify.find(rendered))
		} catch {
			setMessage(body.value || '')
			setLinks(linkify.find(body.value || ''))
		}
	}, [body.value])

	return (
		<div className="max-w-full">
			<input {...typeProps} key={typeProps.key} />
			<input {...channelProps} key={channelProps.key} />
			<input {...eventIdProps} key={eventIdProps.key} />
			<div className="grid grid-cols-1 md:grid-cols-2 gap-10 align-top">
				<TextAreaField
					textareaProps={{
						...getTextareaProps(fields.body),
						onChange: event => body.change(event.target.value),
						className: 'mx-1 resize-none min-h-64 grow w-auto',
						rows: 20,
						placeholder:
							"Hi {{firstname}}\n\nThought we'd sync up about the new AI roll out. Also, would love to introduce you to the rest of the team",
					}}
					labelProps={{
						htmlFor: fields.body.id,
						children: <span className="sr-only">{label}</span>,
					}}
					errors={fields.body.errors}
					wrapperClassName="px-1 flex"
					ref={textareaRef}
				/>
				<div
					ref={containerRef}
					className="w-full flex items-center justify-center"
				>
					<Phone containerRef={containerRef} className="items-start">
						<InstagramScreen message={message} links={links} />
					</Phone>
				</div>
			</div>
		</div>
	)
}
