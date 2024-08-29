import {useRef} from 'react'
import EmailEditor, {EditorRef, EmailEditorProps} from 'react-email-editor'
import {useHydrated} from '~/hooks/use_hydrated'
import {LoaderReturnType} from '~/routes/events+/$id_+/templates+/$slug'

export function EmailTemplates({
	templates,
	slug,
	eventId,
}: {
	templates: LoaderReturnType['data']['templates']
	slug: string
	eventId: string
}) {
	const emailEditorRef = useRef<EditorRef>(null)
	const hydrated = useHydrated()

	const exportHtml = () => {
		const unlayer = emailEditorRef.current?.editor

		unlayer?.exportHtml(data => {
			const {design, html} = data
			console.log('exportHtml', html)
		})
	}

	const onReady: EmailEditorProps['onReady'] = unlayer => {
		// editor is ready
		// you can load your template here;
		// the design json can be obtained by calling
		// unlayer.loadDesign(callback) or unlayer.exportHtml(callback)
		// const templateJson = { DESIGN JSON GOES HERE };
		// unlayer.loadDesign(templateJson);
	}

	// useEffect(() => {
	// 	if (!emailEditorRef.current) return

	// 	emailEditorRef.current.editor?.saveDesign(exportHtml)
	// }, [])

	return (
		<div className="[&_iframe]:rounded-lg grow [&>div]:h-full">
			{hydrated ? (
				<EmailEditor
					ref={emailEditorRef}
					onReady={onReady}
					options={{
						displayMode: 'email',
					}}
					style={{
						borderRadius: '16px',
						flexGrow: '1 !important',
					}}
				/>
			) : null}
		</div>
	)
}
