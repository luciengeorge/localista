import {ViewIcon} from '@hugeicons/react'
import {type ReactElement} from 'react'
import {cn} from '~/utils/misc/misc'
import {TemplateVariables} from './template_variables'
import {buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'

export function EmailPreview({
	label,
	previewHtml,
	variables,
}: {
	label: string
	previewHtml?: string
	variables: Record<string, string | ReactElement>
}) {
	return (
		<div className="flex flex-col">
			<div className="flex items-center justify-between">
				<span className="text-xl font-semibold">{label}</span>
				<Dialog>
					<DialogTrigger className={cn(buttonVariants({variant: 'ghost'}))}>
						preview <ViewIcon />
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
										Preview your email template to see how it looks in your
										inbox.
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
			</div>
			<TemplateVariables variables={variables} />
		</div>
	)
}
