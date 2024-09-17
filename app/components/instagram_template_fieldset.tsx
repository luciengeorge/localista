import {
	getFieldsetProps,
	getInputProps,
	getTextareaProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {TemplateType} from '@prisma/client'
import autosize from 'autosize'
import {capitalCase} from 'change-case'
import * as linkify from 'linkifyjs'
import Mustache from 'mustache'
import {useEffect, useRef, useState} from 'react'
import {type z} from 'zod'
import {useSupportedCss} from '~/hooks/use_supported_css'
import {
	sampleData,
	type TemplateSchema,
} from '~/routes/events+/$id_+/templates+/$slug'
import {TextareaField} from './forms'
import {InstagramScreen} from './instagram_screen'
import {Phone} from './phone'
import {TemplateVariables} from './template_variables'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from './ui/accordion'

export type LinkType = {
	type: string
	value: string
	isLink: boolean
	href: string
	start: number
	end: number
}

export function InstagramTemplateFieldset({
	config,
	index,
}: {
	config: FieldMetadata<z.infer<typeof TemplateSchema>>
	index: number
}) {
	Mustache.escape = text => text
	Mustache.tags = ['[[', ']]']
	const template = config.getFieldset()
	const idProps = getInputProps(template.id, {type: 'hidden'})
	const typeProps = getInputProps(template.type, {type: 'hidden'})
	const channelProps = getInputProps(template.channel, {type: 'hidden'})
	const eventIdProps = getInputProps(template.eventId, {type: 'hidden'})
	const label = template.type.initialValue
		? capitalCase(`${template.type.initialValue} template`)
		: capitalCase('template')
	const [value, setValue] = useState(
		template.body.initialValue ||
			template.type.initialValue === TemplateType.INVITATION
			? template.type.initialValue || `template-${index}`
			: undefined,
	)
	const body = useInputControl(template.body)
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
			const rendered = Mustache.render(body.value || '', sampleData)
			setMessage(rendered)
			setLinks(linkify.find(rendered))
		} catch {
			setMessage(body.value || '')
			setLinks(linkify.find(body.value || ''))
		}
	}, [body.value])

	return (
		<fieldset {...getFieldsetProps(config)} className="max-w-full">
			{template.id.initialValue ? (
				<input {...idProps} key={idProps.key} />
			) : null}
			<input {...typeProps} key={typeProps.key} />
			<input {...channelProps} key={channelProps.key} />
			<input {...eventIdProps} key={eventIdProps.key} />
			<Accordion
				type="single"
				collapsible
				value={value}
				onValueChange={setValue}
				className="bg-white/50 p-6 rounded-lg border max-w-full"
			>
				<AccordionItem
					value={template.type.initialValue || `template-${index}`}
					className="border-0"
				>
					<AccordionTrigger className="outline-none ml-1 pt-0 pb-0">
						<div className="flex items-center gap-3">
							<span className="text-xl font-semibold">{label}</span>
							<TemplateVariables variables={sampleData} />
						</div>
					</AccordionTrigger>
					<AccordionContent className="pt-4">
						<div className="grid md:grid-cols-2 gap-10 align-top">
							<TextareaField
								textareaProps={{
									...getTextareaProps(template.body),
									onChange: event => body.change(event.target.value),
									className: 'mx-1 resize-none min-h-64 grow w-auto',
									rows: 20,
									placeholder:
										"Hi {{firstname}}\n\nThought we'd sync up about the new AI roll out. Also, would love to introduce you to the rest of the team",
								}}
								labelProps={{
									htmlFor: template.body.id,
									children: <span className="sr-only">{label}</span>,
								}}
								errors={template.body.errors}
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
					</AccordionContent>
				</AccordionItem>
			</Accordion>
		</fieldset>
	)
}
