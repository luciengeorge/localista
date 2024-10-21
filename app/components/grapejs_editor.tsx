import {type FieldMetadata, useInputControl} from '@conform-to/react'
import GjsEditor from '@grapesjs/react'
import {Alert01Icon, Cancel01Icon} from '@hugeicons/react'
import grapesjs, {type CommandObject, type Editor} from 'grapesjs'
import plugin from 'grapesjs-preset-newsletter'
import {useCallback, useState} from 'react'
import {each} from 'underscore'
import {type z} from 'zod'
import {
	type sampleData,
	type TemplateSchema,
} from '~/routes/events+/$id_+/_setup+/templates+/$slug'
import {Mustache} from '~/utils/mustache'
import {Alert, AlertDescription, AlertTitle} from './ui/alert'
import {AspectRatio} from './ui/aspect-ratio'

const cmdOutline = 'core:component-outline'

export function GrapejsEditor({
	data,
	body,
	rawBody,
}: {
	data: typeof sampleData
	body: ReturnType<
		FieldMetadata<z.infer<typeof TemplateSchema>>['getFieldset']
	>['body']
	rawBody: ReturnType<
		FieldMetadata<z.infer<typeof TemplateSchema>>['getFieldset']
	>['rawBody']
}) {
	const bodyInput = useInputControl(body)
	const rawBodyInput = useInputControl(rawBody)
	const [showWarning, setShowWarning] = useState(false)
	const [dismissWarning, setDismissWarning] = useState(false)

	const inlineStorage = useCallback(
		(editor: Editor) => {
			editor.Storage.add('inline', {
				async load() {
					return JSON.parse(rawBodyInput.value || '{}').data
				},
				async store(data) {
					const result: string = editor.runCommand('gjs-get-inlined-html')
					const html = `<html>
            ${result}
          <html>`
					setShowWarning(
						!html.includes('[[eventLink]]') && !html.includes(data.eventLink),
					)
					bodyInput.change(html)
					rawBodyInput.change(JSON.stringify({data, html}))
				},
			})
		},
		[bodyInput, rawBodyInput],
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
		[data],
	)

	return (
		<>
			{showWarning && !dismissWarning ? (
				<Alert
					variant="warning"
					className="fixed bottom-3 right-3 z-50 w-auto bg-amber-100"
				>
					<Alert01Icon className="size-4" variant="solid" />
					<div className="flex items-center justify-between gap-1">
						<div className="flex items-center gap-1">
							<AlertTitle>Event link not found</AlertTitle>
						</div>
						<button
							type="button"
							onClick={() => setDismissWarning(true)}
							className="p-1 text-amber-500"
						>
							<span className="sr-only">dismiss warning</span>
							<Cancel01Icon className="size-4 text-amber-600 hover:scale-110 transition-all" />
						</button>
					</div>
					<AlertDescription>
						The event link is missing from the email template. Make sure to
						include it for your guests to RSVP.
					</AlertDescription>
				</Alert>
			) : null}
			<AspectRatio ratio={16 / 9} className="w-full">
				<GjsEditor
					grapesjs={grapesjs}
					grapesjsCss="https://unpkg.com/grapesjs/dist/css/grapes.min.css"
					options={{
						width: '100%',
						height: '100%',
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
			</AspectRatio>
		</>
	)
}
