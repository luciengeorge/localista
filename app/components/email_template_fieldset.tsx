import {
	type FieldMetadata,
	getFieldsetProps,
	getInputProps,
	useInputControl,
} from '@conform-to/react'
import {TemplateType} from '@prisma/client'
import {capitalCase} from 'change-case'
import Mustache from 'mustache'
import {useCallback, useRef, useState} from 'react'
import {renderToString} from 'react-dom/server'
import EmailEditor, {
	type EditorRef,
	type EmailEditorProps,
} from 'react-email-editor'
import {useDebouncedCallback} from 'use-debounce'
import {type z} from 'zod'
import {useHydrated} from '~/hooks/use_hydrated'
import {
	sampleData,
	type TemplateSchema,
} from '~/routes/events+/$id_+/templates+/$slug'
import {Field} from './forms'
import {Spinner} from './spinner'
import {TemplateVariables} from './template_variables'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from './ui/accordion'

export function EmailTemplateFieldset({
	config,
	index,
	userId,
}: {
	config: FieldMetadata<z.infer<typeof TemplateSchema>>
	index: number
	userId: string
}) {
	Mustache.escape = text => text
	Mustache.tags = ['[[', ']]']
	const template = config.getFieldset()
	const idProps = getInputProps(template.id, {type: 'hidden'})
	const typeProps = getInputProps(template.type, {type: 'hidden'})
	const channelProps = getInputProps(template.channel, {type: 'hidden'})
	const eventIdProps = getInputProps(template.eventId, {type: 'hidden'})
	const bodyProps = getInputProps(template.body, {type: 'hidden'})
	const rawBodyProps = getInputProps(template.rawBody, {type: 'hidden'})
	const subjectProps = getInputProps(template.subject, {type: 'text'})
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
	const rawBody = useInputControl(template.rawBody)
	const emailEditorRef = useRef<EditorRef>(null)
	const hydrated = useHydrated()
	const css = `
  .animate-spin {animation: spin 1s linear infinite;}
  @keyframes spin {from {transform: rotate(0deg);} to {transform: rotate(360deg);}}
  .text-white {color: white;}
  .size-6 {width: 2rem;height: 2rem;}
  path {fill: #EA570C;}
  `

	const exportHtml = useCallback(() => {
		const unlayer = emailEditorRef.current?.editor

		unlayer?.exportHtml(data => {
			const {html, design} = data
			body.change(JSON.stringify(html))
			rawBody.change(JSON.stringify({html, design}))
		})
	}, [body, rawBody])
	const designUpdatedCallback = useDebouncedCallback(exportHtml, 500)

	const onReady: EmailEditorProps['onReady'] = unlayer => {
		if (rawBody.value) {
			unlayer.loadDesign(JSON.parse(rawBody.value).design)
		}
		unlayer.addEventListener('design:updated', designUpdatedCallback)
		unlayer.registerCallback('previewHtml', function (params: any, done: any) {
			const html = Mustache.render(params.html, sampleData)
			console.log(html)
			done({html})
		})
	}

	return (
		<fieldset {...getFieldsetProps(config)} className="grow">
			{template.id.initialValue ? (
				<input {...idProps} key={idProps.key} />
			) : null}
			<input {...typeProps} key={typeProps.key} />
			<input {...channelProps} key={channelProps.key} />
			<input {...eventIdProps} key={eventIdProps.key} />
			<input {...bodyProps} key={bodyProps.key} />
			<input {...rawBodyProps} key={rawBodyProps.key} />

			<Accordion
				type="single"
				collapsible
				value={value}
				onValueChange={setValue}
				className="bg-white/50 p-6 rounded-lg border h-full"
			>
				<AccordionItem
					value={template.type.initialValue || `template-${index}`}
					className="h-full border-0"
				>
					<AccordionTrigger className="outline-none ml-1 pt-0 pb-0">
						<div className="flex items-center gap-3">
							<span className="text-xl font-semibold">{label}</span>
							<TemplateVariables variables={sampleData} />
						</div>
					</AccordionTrigger>
					<AccordionContent className="pt-4">
						{hydrated ? (
							<>
								<Field
									inputProps={{...subjectProps, placeholder: 'Subject line'}}
									labelProps={{
										children: <span className="px-1">Subject</span>,
										htmlFor: template.subject.id,
									}}
									labelWrapperClassName="px-1 flex"
									errors={template.subject.errors}
								/>
								<EmailEditor
									ref={emailEditorRef}
									onReady={onReady}
									minHeight="750px"
									options={{
										displayMode: 'email',
										user: {
											id: userId,
										},
										editor: {
											autoSelectOnDrop: true,
										},
										features: {
											audit: true,
										},
										appearance: {
											theme: 'modern_light',
											loader: {
												html: renderToString(
													<Spinner
														active
														className="[&>path]:fill-primary size-6"
													/>,
												),
												css,
											},
										},
									}}
									style={{
										borderRadius: '16px',
										flexGrow: '1 !important',
										padding: '0 0.25rem',
									}}
								/>
							</>
						) : null}
					</AccordionContent>
				</AccordionItem>
			</Accordion>
		</fieldset>
	)
}
