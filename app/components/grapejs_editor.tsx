import {type FieldMetadata, useInputControl} from '@conform-to/react'
import GjsEditor from '@grapesjs/react'
import {Alert01Icon, Cancel01Icon} from '@hugeicons/react'
import grapesjs, {type Editor} from 'grapesjs'
import newsletterPlugin from 'grapesjs-preset-newsletter'
// import projectManagerPlugin from 'grapesjs-project-manager'
import {useCallback, useState} from 'react'
import {renderToString} from 'react-dom/server'
import {type z} from 'zod'
import {useHydrated} from '~/hooks/use_hydrated'
import {
	type sampleData,
	type TemplateSchema,
} from '~/routes/events+/$id_+/_setup+/templates+/$slug'
import {extendPreview} from '~/utils/grapejs'
import {Spinner} from './spinner'
import {Alert, AlertDescription, AlertTitle} from './ui/alert'
import {AspectRatio} from './ui/aspect-ratio'

const showTemplateCommand = 'showTemplates'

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
	const hydrated = useHydrated()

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
			extendPreview(editor, data)

			editor.Commands.add(showTemplateCommand, {
				run(editor: Editor) {
					editor.Modal.open({
						title: 'Templates',
						content: renderToString(
							<>
								<h1>hello</h1>
							</>,
						),
					}).onceClose(() => this.stopCommand())
				},
			})

			const pn = editor.Panels
			pn.addButton('options', {
				id: showTemplateCommand,
				className: 'fa fa-solid fa-folder-open',
				attributes: {
					title: 'Open templates',
				},
				command: showTemplateCommand,
			})
		},
		[data],
	)

	if (!hydrated) {
		return (
			<div className="flex items-center justify-center h-96">
				<Spinner active className="[&>path]:fill-primary size-10" />
			</div>
		)
	}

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
					plugins={[newsletterPlugin, inlineStorage]}
					onEditor={onEditor}
				/>
			</AspectRatio>
		</>
	)
}
