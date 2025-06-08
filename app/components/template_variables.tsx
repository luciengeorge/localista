import {ArrowRight02Icon, InformationCircleIcon} from '@hugeicons/react'
import {type ReactElement, useCallback, useState} from 'react'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

export function TemplateVariables({
	variables,
}: {
	variables: Record<string, string | ReactElement>
}) {
	const [popoverOpen, setPopoverOpen] = useState(false)
	const handleOnClick = useCallback((event: React.MouseEvent) => {
		event.stopPropagation()
		setPopoverOpen(prev => !prev)
	}, [])

	return (
		<Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
			<PopoverTrigger asChild className="flex items-center gap-1">
				<button type="button" onClick={handleOnClick}>
					Personalise with variables
					<InformationCircleIcon className="size-4 text-gray-400 transition-colors hover:text-primary" />
				</button>
			</PopoverTrigger>
			<PopoverContent className="max-h-[500px] !max-w-full overflow-y-auto pb-3">
				<h6 className="rounded-t bg-gray-100 p-3 text-sm font-bold">
					Variables (e.g. {`@firstName`})
				</h6>
				<ul className="mt-2 list-inside list-disc space-y-1 px-3">
					{Object.entries(variables).map(([key, value]) => (
						<li
							key={key}
							className="grid grid-cols-3 gap-3 align-middle text-sm text-gray-700"
						>
							<code>{key}</code>
							<div className="flex items-center justify-center">
								<ArrowRight02Icon className="w-3" />
							</div>
							<span className="[&_div]:!justify-start [&_img]:size-10">
								{value}
							</span>
						</li>
					))}
				</ul>
			</PopoverContent>
		</Popover>
	)
}
