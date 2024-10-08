import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {Reference, Relativeness, Segment, TimeRelation} from '@prisma/client'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {format, getTime} from 'date-fns'
import {useCallback, useRef, useState} from 'react'
import {renderToString} from 'react-dom/server'
import EmailEditor, {
	type EditorRef,
	type EmailEditorProps,
} from 'react-email-editor'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {useDebouncedCallback} from 'use-debounce'
import {type z} from 'zod'
import {useHydrated} from '~/hooks/use_hydrated'
import {type action as testEmailAction} from '~/routes/api+/emails+/test'
import {
	sampleData,
	type TemplateSchema,
	type loader as templateLoader,
} from '~/routes/events+/$id_+/_setup+/templates+/$slug'
import {formatAddress} from '~/utils/event_address'
import {getEventPublicUrl} from '~/utils/misc'
import {Mustache} from '~/utils/mustache'
import {CheckboxField, ErrorList, Field} from './forms'
import {Label} from './label'
import {Spinner} from './spinner'
import {TemplateVariables} from './template_variables'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from './ui/accordion'
import {Button} from './ui/button'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export const css = `
  .animate-spin {animation: spin 1s linear infinite;}
  @keyframes spin {from {transform: rotate(0deg);} to {transform: rotate(360deg);}}
  .text-white {color: white;}
  .size-6 {width: 2rem;height: 2rem;}
  path {fill: #EA570C;}
  `

export function EmailTemplateFieldset({
	config,
	index,
}: {
	config: FieldMetadata<z.infer<typeof TemplateSchema>>
	index: number
}) {
	const {event, userId} = useLoaderData<typeof templateLoader>()
	const eventId = event.id
	const template = config.getFieldset()
	const csrfToken = useAuthenticityToken()
	const fetcher = useFetcher<typeof testEmailAction>()
	const isPending =
		fetcher.state === 'loading' || fetcher.state === 'submitting'
	const isLoading = useSpinDelay(isPending)
	const label = template.type.initialValue
		? capitalCase(`${template.type.initialValue} template`)
		: capitalCase('template')
	const [value, setValue] = useState(
		template.type.initialValue || `template-${index}`,
	)
	const body = useInputControl(template.body)
	const rawBody = useInputControl(template.rawBody)
	const timeRelation = useInputControl(template.timeRelation)
	const relativeness = useInputControl(template.relativeness)
	const reference = useInputControl(template.reference)
	const emailEditorRef = useRef<EditorRef>(null)
	const hydrated = useHydrated()
	const options = Object.values(Segment).map(segment => ({
		label: capitalCase(segment),
		value: segment.toString(),
	}))

	const exportHtml = useCallback(() => {
		const unlayer = emailEditorRef.current?.editor

		unlayer?.exportHtml(data => {
			const {html, design} = data
			body.change(html)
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
			try {
				const html = Mustache.render(params.html, {
					...sampleData,
					eventName: event.title,
					eventDescription: event.description,
					eventLocation: event.address
						? formatAddress(event.address)
						: 'No location provided',
					eventLink: getEventPublicUrl(event.id, event.client.slug),
					eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
					eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
					eventStartTime: getTime(event.startDate),
					eventEndTime: getTime(event.endDate),
				})

				done({html})
			} catch {
				done({html: params.html})
			}
		})
	}

	const sendTestEmail = useCallback(() => {
		const formData = new FormData()
		formData.append('csrf', csrfToken)
		formData.append('eventId', eventId)
		formData.append('html', body.value || '')
		if (template.subject.initialValue) {
			formData.append('subject', template.subject.initialValue)
		}
		if (template.previewText.initialValue) {
			formData.append('previewText', template.previewText.initialValue)
		}
		fetcher.submit(formData, {
			method: 'POST',
			action: '/api/emails/test',
			encType: 'multipart/form-data',
		})
	}, [
		body.value,
		csrfToken,
		eventId,
		fetcher,
		template.previewText.initialValue,
		template.subject.initialValue,
	])
	console.log(template.segments.name)

	return (
		<fieldset {...getFieldsetProps(config)} className="grow">
			{template.id.initialValue ? (
				<input {...getInputProps(template.id, {type: 'hidden'})} />
			) : null}
			<input {...getInputProps(template.type, {type: 'hidden'})} />
			<input {...getInputProps(template.channel, {type: 'hidden'})} />
			<input {...getInputProps(template.eventId, {type: 'hidden'})} />
			<input {...getInputProps(template.body, {type: 'hidden'})} />
			<input {...getInputProps(template.rawBody, {type: 'hidden'})} />
			<input {...getInputProps(template.timeRelation, {type: 'hidden'})} />
			<input {...getInputProps(template.relativeness, {type: 'hidden'})} />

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
								<div>
									<div>
										<Label className="px-1">Guests</Label>
										<div className="mt-2 px-1">
											<fieldset className="flex flex-wrap gap-3">
												{options.map(option => (
													<CheckboxField
														key={option.value}
														buttonProps={{
															...getInputProps(template.segments, {
																type: 'checkbox',
															}),
															name: template.segments.name,
															value: option.value,
															defaultChecked:
																template.segments.initialValue?.includes(
																	option.value,
																),
														}}
														labelProps={{
															children: option.label,
															htmlFor: template.segments.id,
														}}
														errors={template.segments.errors}
													/>
												))}
												<div className="min-h-[32px] px-4 pb-3 pt-1">
													<ErrorList errors={template.type.errors} />
												</div>
											</fieldset>
										</div>
									</div>
									<div>
										<Label>Schedule email</Label>
										<div className="flex items-start gap-3 pl-1 mt-2">
											<div>
												<Select
													value={relativeness.value}
													onValueChange={relativeness.change}
												>
													<SelectTrigger className="w-max min-w-[180px]">
														<SelectValue placeholder="Select a time frame" />
													</SelectTrigger>
													<SelectContent>
														{Object.values(Relativeness).map(rel => (
															<SelectItem key={rel} value={rel}>
																{capitalCase(rel)}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
												<div className="min-h-[32px] px-4 pb-3 pt-1">
													<ErrorList errors={template.relativeness.errors} />
												</div>
											</div>
											{match(relativeness.value)
												.with(Relativeness.NOW, () => null)
												.with(Relativeness.IN, () => (
													<>
														<Field
															inputProps={{
																...getInputProps(template.days, {
																	type: 'number',
																}),
																placeholder: 'Days',
															}}
															labelProps={{
																htmlFor: template.days.id,
															}}
															labelWrapperClassName="px-1 mt-0 flex"
															suffix="days"
															errors={template.days.errors}
														/>
														<div>
															<Select
																value={timeRelation.value}
																onValueChange={timeRelation.change}
															>
																<SelectTrigger className="w-max min-w-[180px]">
																	<SelectValue placeholder="Select time relation" />
																</SelectTrigger>
																<SelectContent>
																	{Object.values(TimeRelation).map(
																		timeRelation => (
																			<SelectItem
																				key={timeRelation}
																				value={timeRelation}
																			>
																				{capitalCase(timeRelation)}
																			</SelectItem>
																		),
																	)}
																</SelectContent>
															</Select>
															<div className="min-h-[32px] px-4 pb-3 pt-1">
																<ErrorList
																	errors={template.timeRelation.errors}
																/>
															</div>
														</div>
														<div>
															<Select
																value={reference.value}
																onValueChange={reference.change}
															>
																<SelectTrigger className="w-max min-w-[180px]">
																	<SelectValue placeholder="Select reference" />
																</SelectTrigger>
																<SelectContent>
																	{Object.values(Reference).map(reference => (
																		<SelectItem
																			key={reference}
																			value={reference}
																		>
																			{capitalCase(reference)}
																		</SelectItem>
																	))}
																</SelectContent>
															</Select>
															<div className="min-h-[32px] px-4 pb-3 pt-1">
																<ErrorList errors={template.reference.errors} />
															</div>
														</div>
													</>
												))
												.with(Relativeness.ON, () => (
													<Field
														inputProps={{
															...getInputProps(template.sendAt, {
																type: 'datetime-local',
															}),
															placeholder: 'Send at',
														}}
														labelProps={{
															htmlFor: template.sendAt.id,
														}}
														labelWrapperClassName="px-1 mt-0 flex"
														errors={template.sendAt.errors}
													/>
												))
												.run()}
										</div>
									</div>
								</div>
								<Field
									inputProps={{
										...getInputProps(template.subject, {
											type: 'text',
										}),
										placeholder: 'Subject line',
									}}
									labelProps={{
										children: <span className="px-1">Subject</span>,
										htmlFor: template.subject.id,
									}}
									labelWrapperClassName="px-1 flex"
									errors={template.subject.errors}
								/>
								<Field
									inputProps={{
										...getInputProps(template.previewText, {
											type: 'text',
										}),
										placeholder: 'Pre header',
									}}
									labelProps={{
										children: <span className="px-1">Preview text</span>,
										htmlFor: template.previewText.id,
									}}
									labelWrapperClassName="px-1 flex"
									errors={template.previewText.errors}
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
										projectId: 227009,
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
								<div className="mt-3 flex justify-end">
									<Button
										type="button"
										variant="default"
										onClick={sendTestEmail}
										disabled={isPending}
										className="items-center gap-2"
									>
										<span>Send test email</span>
										<Spinner
											active={isLoading}
											className="[&>path]:fill-gray-400 size-4"
										/>
									</Button>
								</div>
							</>
						) : (
							<Spinner active className="[&>path]:fill-primary size-6" />
						)}
					</AccordionContent>
				</AccordionItem>
			</Accordion>
		</fieldset>
	)
}
