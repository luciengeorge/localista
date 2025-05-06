import {ViewIcon} from '@hugeicons/react'
import {useEffect, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as renderPreviewEmailAction} from '~/routes/api+/_util+/render-preview-email'
import {Button} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'

export function EmailPreviewDialog({
	rawBody,
	variables,
}: {
	rawBody?: string
	variables?: Record<string, string>
}) {
	const [open, setOpen] = useState(false)
	const [previewHtml, setPreviewHtml] = useState<string>('')

	const previewFetcher = useAsyncFetcher<typeof renderPreviewEmailAction>()
	const csrf = useAuthenticityToken()

	useEffect(() => {
		if (open) {
			const formData = new FormData()
			formData.append('csrf', csrf)
			formData.append('rawBody', rawBody || '{}')
			if (variables) formData.append('variables', JSON.stringify(variables))

			previewFetcher
				.submit(formData, {
					method: 'POST',
					action: '/api/render-preview-email',
				})
				.then(response => {
					if (response?.status === 'success') {
						setPreviewHtml(response.previewHtml)
					}
				})
		}
	}, [open, csrf, previewFetcher, rawBody, variables])

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button
					type="button"
					variant="ghost"
					className="absolute top-0 right-0 z-20"
				>
					<span>Preview</span>
					<ViewIcon />
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-screen-md">
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<ViewIcon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Preview email template</DialogTitle>
							<DialogDescription>
								Preview your email template to see how it looks in your inbox.
							</DialogDescription>
						</DialogHeader>
					</div>
				</div>
				<iframe
					srcDoc={previewHtml}
					className="w-full h-full border rounded-lg min-h-[500px]"
					title="preview-html"
				/>
			</DialogContent>
		</Dialog>
	)
}
