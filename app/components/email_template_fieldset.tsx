import {
	type FieldMetadata,
	getFieldsetProps,
	getInputProps,
	useInputControl,
} from '@conform-to/react'
import {ArrowRightIcon} from '@heroicons/react/24/outline'
import {TemplateType} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useCallback, useMemo, useRef, useState} from 'react'
import {renderToString} from 'react-dom/server'
import EmailEditor, {
	type EditorRef,
	type EmailEditorProps,
} from 'react-email-editor'
import {useDebouncedCallback} from 'use-debounce'
import {type z} from 'zod'
import {useHydrated} from '~/hooks/use_hydrated'
import {type TemplateSchema} from '~/routes/events+/$id_+/templates+/$slug'
import {InformationCircleIcon} from './icons/information_circle_icon'
import {Spinner} from './spinner'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from './ui/accordion'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

export function EmailTemplateFieldset({
	config,
	index,
	userId,
}: {
	config: FieldMetadata<z.infer<typeof TemplateSchema>>
	index: number
	userId: string
}) {
	const template = config.getFieldset()
	const idProps = getInputProps(template.id, {type: 'hidden'})
	const typeProps = getInputProps(template.type, {type: 'hidden'})
	const channelProps = getInputProps(template.channel, {type: 'hidden'})
	const eventIdProps = getInputProps(template.eventId, {type: 'hidden'})
	const bodyProps = getInputProps(template.body, {type: 'hidden'})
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
	const emailEditorRef = useRef<EditorRef>(null)
	const hydrated = useHydrated()
	const sampleData = useMemo(() => {
		return {
			firstName: 'Austin',
			lastName: 'Evans',
		}
	}, [])
	const [popovenOpen, setPopoverOpen] = useState(false)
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
			const {design} = data
			body.change(JSON.stringify(design))
		})
	}, [body])
	const designUpdatedCallback = useDebouncedCallback(exportHtml, 500)
	const handleOnClick = useCallback((event: React.MouseEvent) => {
		event.stopPropagation()
		setPopoverOpen(prev => !prev)
	}, [])

	const onReady: EmailEditorProps['onReady'] = unlayer => {
		if (body.value) {
			unlayer.loadDesign(JSON.parse(body.value))
		}
		unlayer.addEventListener('design:updated', designUpdatedCallback)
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

			<Accordion
				type="single"
				collapsible
				value={value}
				onValueChange={setValue}
				className="bg-white/50 p-6 rounded-lg border h-full"
			>
				<AccordionItem
					value={template.type.initialValue || `template-${index}`}
					className="h-full"
				>
					<AccordionTrigger className="outline-none ml-1 pt-0">
						<div className="flex items-center gap-3">
							<span className="text-xl font-semibold">{label}</span>
							<Popover open={popovenOpen} onOpenChange={setPopoverOpen}>
								<PopoverTrigger asChild>
									<span role="button" onClick={handleOnClick}>
										<span className="sr-only">see variables</span>
										<InformationCircleIcon className="text-gray-400 transition-colors hover:text-primary" />
									</span>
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
					<AccordionContent>
						{hydrated ? (
							<EmailEditor
								ref={emailEditorRef}
								onReady={onReady}
								minHeight="750px"
								options={{
									displayMode: 'email',
									user: {
										id: userId,
									},
									mergeTags: {
										firstName: {
											name: 'First Name',
											value: '{{firstName}}',
											sample: sampleData.firstName,
										},
										lastName: {
											name: 'Last Name',
											value: '{{lastName}}',
											sample: sampleData.lastName,
										},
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
								}}
							/>
						) : null}
					</AccordionContent>
				</AccordionItem>
			</Accordion>
		</fieldset>
	)
}
