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
					<InformationCircleIcon className="text-gray-400 size-4 transition-colors hover:text-primary" />
				</button>
			</PopoverTrigger>
			<PopoverContent className="pb-3 !max-w-full max-h-[500px] overflow-y-auto">
				<h6 className="text-sm font-bold bg-gray-100 p-3 rounded-t">
					Variables (e.g. {`@firstName`})
				</h6>
				<ul className="list-disc list-inside mt-2 space-y-1 px-3">
					{Object.entries(variables).map(([key, value]) => (
						<li
							key={key}
							className="text-sm text-gray-700 grid grid-cols-3 gap-3 align-middle"
						>
							<code>{key}</code>
							<div className="flex items-center justify-center">
								<ArrowRight02Icon className="w-3" />
							</div>
							<span className="[&_img]:size-10 [&_div]:!justify-start">
								{value}
							</span>
						</li>
					))}
				</ul>
			</PopoverContent>
		</Popover>
	)
}
