import GjsEditor from '@grapesjs/react'
import {Alert01Icon, Cancel01Icon} from '@hugeicons/react'
import grapesjs, {type Editor} from 'grapesjs'
import newsletterPlugin from 'grapesjs-preset-newsletter'
import {useCallback, useState} from 'react'
import {useHydrated} from '~/hooks/use_hydrated'
import {type sampleData} from '~/routes/events+/$id_+/_setup+/templates+/$slug'
import {extendPreview} from '~/utils/grapejs'
import {Spinner} from './spinner'
import {Alert, AlertDescription, AlertTitle} from './ui/alert'
import {AspectRatio} from './ui/aspect-ratio'

export function GrapejsEditor({
	data,
	bodyValue,
	rawBodyValue,
	changeBodyValue,
	changeRawBodyValue,
}: {
	data: typeof sampleData
	bodyValue?: string
	rawBodyValue?: string
	changeBodyValue: React.Dispatch<React.SetStateAction<string | undefined>>
	changeRawBodyValue: React.Dispatch<React.SetStateAction<string | undefined>>
}) {
	const [showWarning, setShowWarning] = useState(false)
	const [dismissWarning, setDismissWarning] = useState(false)
	const hydrated = useHydrated()
	const inlineStorage = useCallback(
		(editor: Editor) => {
			editor.Storage.add('inline', {
				async load() {
					return JSON.parse(rawBodyValue || '{}').data
				},
				async store(data) {
					const result: string = editor.runCommand('gjs-get-inlined-html')
					const html = `<html>
            ${result}
          <html>`
					setShowWarning(
						!html.includes('[[eventLink]]') && !html.includes(data.eventLink),
					)
					changeBodyValue(html)
					changeRawBodyValue(JSON.stringify({data, html}))
				},
			})
		},
		[changeBodyValue, changeRawBodyValue, rawBodyValue],
	)

	const onEditor = useCallback(
		(editor: Editor) => {
			extendPreview(editor, data)
			editor.Storage.add('inline', {
				async load() {
					return JSON.parse(rawBodyValue || '{}').data
				},
				async store(data) {
					const result: string = editor.runCommand('gjs-get-inlined-html')
					const html = `<html>
            ${result}
          <html>`
					setShowWarning(
						!html.includes('[[eventLink]]') && !html.includes(data.eventLink),
					)
					changeBodyValue(html)
					changeRawBodyValue(JSON.stringify({data, html}))
				},
			})
		},
		[changeBodyValue, changeRawBodyValue, data, rawBodyValue],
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
