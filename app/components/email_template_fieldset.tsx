import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import GjsEditor from '@grapesjs/react'
import {Reference, Relativeness, TimeRelation} from '@prisma/client'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {format, getTime} from 'date-fns'
import grapesjs, {type CommandObject, type Editor} from 'grapesjs'
import plugin from 'grapesjs-preset-newsletter'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {each} from 'underscore'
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
import {ErrorList, Field} from './forms'
import {Label} from './label'
import {Spinner} from './spinner'
import {TemplateVariables} from './template_variables'
import {Button} from './ui/button'
import {DateTimePicker} from './ui/calendar'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

const cmdOutline = 'core:component-outline'
export const css = `
  .animate-spin {animation: spin 1s linear infinite;}
  @keyframes spin {from {transform: rotate(0deg);} to {transform: rotate(360deg);}}
  .text-white {color: white;}
  .size-6 {width: 2rem;height: 2rem;}
  path {fill: #EA570C;}
  `

export function EmailTemplateFieldset({
	config,
}: {
	config: FieldMetadata<z.infer<typeof TemplateSchema>>
}) {
	const {event} = useLoaderData<typeof templateLoader>()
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

	const body = useInputControl(template.body)
	const rawBody = useInputControl(template.rawBody)
	const timeRelation = useInputControl(template.timeRelation)
	const relativeness = useInputControl(template.relativeness)
	const reference = useInputControl(template.reference)
	const [subject, setSubject] = useState(template.subject.initialValue)
	const [previewText, setPreviewText] = useState(
		template.previewText.initialValue,
	)
	const hydrated = useHydrated()
	const ref = useRef<HTMLIFrameElement>(null)
	const sendTestEmail = useCallback(() => {
		const formData = new FormData()
		formData.append('csrf', csrfToken)
		formData.append('eventId', eventId)
		formData.append('html', body.value || '')
		if (subject) {
			formData.append('subject', subject)
		}
		if (previewText) {
			formData.append('previewText', previewText)
		}
		fetcher.submit(formData, {
			method: 'POST',
			action: '/api/emails/test',
			encType: 'multipart/form-data',
		})
	}, [body.value, csrfToken, eventId, fetcher, previewText, subject])

	const inlineStorage = useCallback(
		(editor: Editor) => {
			editor.Storage.add('inline', {
				async load() {
					return JSON.parse(rawBody.value || '{}').data
				},
				async store(data) {
					const result: string = editor.runCommand('gjs-get-inlined-html')
					const html = `<html>
          ${result}
        <html>`
					body.change(html)
					rawBody.change(JSON.stringify({data, html}))
				},
			})
		},
		[body, rawBody],
	)

	const onEditor = useCallback(
		(editor: Editor) => {
			const commands = editor.Commands
			commands.extend('core:preview', {
				getPanels(editor: Editor) {
					if (!this.panels) {
						this.panels = editor.Panels.getPanels()
					}

					return this.panels
				},

				preventDrag(opts: any) {
					opts.abort = 1
				},

				tglEffects(on: boolean) {
					const {em} = this
					const mthEv = on ? 'on' : 'off'
					if (em) {
						const canvas = em.Canvas
						const body = canvas.getBody()
						const tlb = canvas.getToolbarEl()
						tlb && (tlb.style.display = on ? 'none' : '')
						if (body) {
							const elP = body.querySelectorAll(`.${this.ppfx}no-pointer`)
							each(
								elP,
								item =>
									((item as HTMLElement).style.pointerEvents = on ? 'all' : ''),
							)
						}
						em[mthEv]('run:tlb-move:before', this.preventDrag)
					}
				},

				run(editor, sender) {
					this.sender = sender
					this.selected = [...editor.getSelectedAll()]
					editor.select()

					if (!this.shouldRunSwVisibility) {
						this.shouldRunSwVisibility = editor.Commands.isActive(cmdOutline)
					}

					this.shouldRunSwVisibility && editor.stopCommand(cmdOutline)
					editor.getModel().stopDefault()

					const panels = this.getPanels(editor)
					const canvas = editor.Canvas.getElement()
					const editorEl = editor.getEl()!
					const pfx = editor.Config.stylePrefix

					if (!this.helper) {
						const helper = document.createElement('span')
						helper.className = `${pfx}off-prv fa fa-eye-slash`
						editorEl.appendChild(helper)
						helper.onclick = () => this.stopCommand()
						this.helper = helper
					}

					this.helper.style.display = 'inline-block'

					panels.forEach((panel: any) => panel.set('visible', false))

					const canvasS = canvas.style
					canvasS.width = '100%'
					canvasS.height = '100%'
					canvasS.top = '0'
					canvasS.left = '0'
					canvasS.padding = '0'
					canvasS.margin = '0'

					this.originalComponents = editor.getComponents().toJSON()
					this.originalCss = editor.getCss()
					this.originalHtml = editor.getHtml()

					const data = {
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
					}
					let parsedHtml = ''
					try {
						parsedHtml = Mustache.render(editor.getHtml(), data)
					} catch (error) {
						parsedHtml = editor.getHtml()
					}

					editor.setComponents(parsedHtml)
					editor.setStyle(this.originalCss)

					editor.refresh()
					this.tglEffects(1)
				},

				stop(editor) {
					const {sender = {}, selected} = this
					sender.set && sender.set('active', 0)
					const panels = this.getPanels(editor)

					if (this.shouldRunSwVisibility) {
						editor.runCommand(cmdOutline)
						this.shouldRunSwVisibility = false
					}

					editor.getModel().runDefault()
					panels.forEach((panel: any) => panel.set('visible', true))

					const canvas = editor.Canvas.getElement()
					canvas.setAttribute('style', '')
					selected && editor.select(selected)
					delete this.selected

					if (this.helper) {
						this.helper.style.display = 'none'
					}
					editor.setComponents(this.originalHtml)
					editor.setStyle(this.originalCss)

					editor.refresh()
					this.tglEffects()
				},
			} as CommandObject<{}, {[k: string]: any}>)
		},
		[
			event.address,
			event.client.slug,
			event.description,
			event.endDate,
			event.id,
			event.startDate,
			event.title,
		],
	)

	const adjustSize = useCallback(() => {
		if (!ref.current) return

		ref.current.style.height =
			ref.current.contentWindow?.document.documentElement.scrollHeight + 'px'
	}, [])

	useEffect(() => {
		adjustSize()
	}, [adjustSize])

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
			<input {...getInputProps(template.reference, {type: 'hidden'})} />
			<input {...getInputProps(template.days, {type: 'hidden'})} />
			<input {...getInputProps(template.sendAt, {type: 'hidden'})} />

			<div className="flex flex-col">
				<span className="text-xl font-semibold">{label}</span>
				<TemplateVariables variables={sampleData} />
			</div>
			{hydrated ? (
				<>
					<div className="mt-3">
						<Label>Schedule email</Label>
						<div className="flex items-start gap-3 mt-2">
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
													{Object.values(TimeRelation).map(timeRelation => (
														<SelectItem key={timeRelation} value={timeRelation}>
															{capitalCase(timeRelation)}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
											<div className="min-h-[32px] px-4 pb-3 pt-1">
												<ErrorList errors={template.timeRelation.errors} />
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
														<SelectItem key={reference} value={reference}>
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
									<>
										<DateTimePicker
											startDate={template.sendAt}
											endDate={template.sendAt}
											isSingleDay={true}
										/>
										<span className="h-9 flex items-center">
											{event.timezone}
										</span>
									</>
								))
								.run()}
						</div>
					</div>

					<Field
						inputProps={{
							...getInputProps(template.subject, {
								type: 'text',
							}),
							placeholder: 'Subject line',
							onChange: e => setSubject(e.target.value),
						}}
						labelProps={{
							children: 'Subject',
							htmlFor: template.subject.id,
						}}
						labelWrapperClassName="flex"
						errors={template.subject.errors}
					/>
					<Field
						inputProps={{
							...getInputProps(template.previewText, {
								type: 'text',
							}),
							placeholder: 'Pre header',
							onChange: e => setPreviewText(e.target.value),
						}}
						labelProps={{
							children: 'Preview text',
							htmlFor: template.previewText.id,
						}}
						labelWrapperClassName="flex"
						errors={template.previewText.errors}
					/>
					<GjsEditor
						grapesjs={grapesjs}
						grapesjsCss="https://unpkg.com/grapesjs/dist/css/grapes.min.css"
						options={{
							width: '100%',
							height: '750px',
							storageManager: {
								autosave: true,
								type: 'inline',
							},
							pluginsOpts: {
								'gjs-preset-newsletter': {
									inlineCss: true,
								},
							},
						}}
						plugins={[plugin, inlineStorage]}
						onEditor={onEditor}
					/>

					<div className="mt-3 flex gap-3 justify-end">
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
		</fieldset>
	)
}
