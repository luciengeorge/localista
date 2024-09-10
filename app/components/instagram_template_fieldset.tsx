import {
	getFieldsetProps,
	getInputProps,
	getTextareaProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {ArrowRightIcon} from '@heroicons/react/24/outline'
import {TemplateType} from '@prisma/client'
import autosize from 'autosize'
import {capitalCase} from 'change-case'
import * as linkify from 'linkifyjs'
import Mustache from 'mustache'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {type z} from 'zod'
import {useSupportedCss} from '~/hooks/use_supported_css'
import {type TemplateSchema} from '~/routes/events+/$id_+/templates+/$slug'
import {TextareaField} from './forms'
import {InformationCircleIcon} from './icons/information_circle_icon'
import {InstagramScreen} from './instagram_screen'
import {Phone} from './phone'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from './ui/accordion'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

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
	const sampleData = useMemo(() => {
		return {
			firstName: 'Austin',
			lastName: 'Evans',
		}
	}, [])
	const [message, setMessage] = useState(body.value || '')
	const [popovenOpen, setPopoverOpen] = useState(false)
	const handleOnClick = useCallback((event: React.MouseEvent) => {
		event.stopPropagation()
		setPopoverOpen(prev => !prev)
	}, [])

	useEffect(() => {
		if (isFieldSizingSupported || !textareaRef.current) return

		autosize(textareaRef.current)
	}, [isFieldSizingSupported])

	useEffect(() => {
		if (!body.value) return

		setLinks(linkify.find(body.value))
	}, [body.value])

	useEffect(() => {
		try {
			const rendered = Mustache.render(body.value || '', sampleData)
			setMessage(rendered)
		} catch {
			setMessage(body.value || '')
		}
	}, [body.value, sampleData])

	return (
		<fieldset {...getFieldsetProps(config)}>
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
				className="bg-white/50 p-6 rounded-lg border"
			>
				<AccordionItem
					value={template.type.initialValue || `template-${index}`}
					className="border-0"
				>
					<AccordionTrigger className="outline-none ml-1 pt-0 pb-0">
						<div className="flex items-center gap-3">
							<span className="text-xl font-semibold">{label}</span>
							<Popover open={popovenOpen} onOpenChange={setPopoverOpen}>
								<PopoverTrigger asChild>
									<button type="button" onClick={handleOnClick}>
										<span className="sr-only">see variables</span>
										<InformationCircleIcon className="text-primary" />
									</button>
								</PopoverTrigger>
								<PopoverContent className="pb-3">
									<h6 className="text-sm font-bold bg-gray-100 p-3 rounded-t">
										Variables (e.g. {`{{firstName}}`})
									</h6>
									<ul className="list-disc list-inside mt-2 space-y-1 px-3">
										{Object.entries(sampleData).map(([key, value]) => (
											<li
												key={key}
												className="text-sm text-gray-700 flex items-center justify-between gap-3"
											>
												<code>{key}</code> <ArrowRightIcon className="w-3" />{' '}
												{value}
											</li>
										))}
									</ul>
								</PopoverContent>
							</Popover>
						</div>
					</AccordionTrigger>
					<AccordionContent className="pt-4">
						<div className="grid md:grid-cols-2 gap-10 align-top">
							<TextareaField
								textareaProps={{
									...getTextareaProps(template.body),
									onChange: event => body.change(event.target.value),
									className: 'mx-1 resize-none min-h-64',
									rows: 20,
									placeholder:
										"Hi {{firstname}}\n\nThought we'd sync up about the new AI roll out. Also, would love to introduce you to the rest of the team",
								}}
								labelProps={{
									htmlFor: template.body.id,
									children: <span className="sr-only">{label}</span>,
								}}
								errors={template.body.errors}
								ref={textareaRef}
							/>
							<div ref={containerRef}>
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
