import {ViewIcon} from '@hugeicons/react'
import {Button} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'

export function EmailPreviewDialog({previewHtml}: {previewHtml?: string}) {
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button
					type="button"
					variant="ghost"
					className="absolute top-1 right-1 z-20"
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
