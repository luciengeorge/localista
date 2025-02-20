import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

type TruncatedSpanProps = React.ComponentPropsWithoutRef<'span'> & {
	maxLength?: number
}

export function TruncatedSpan({
	maxLength = Infinity,
	children,
	...props
}: TruncatedSpanProps) {
	if (typeof children !== 'string')
		throw new Error('TruncatedSpan only accepts string children')
	const truncate = children.length > maxLength
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<span {...props}>
					{truncate ? children.slice(0, maxLength) + '...' : children}
				</span>
			</TooltipTrigger>
			<TooltipContent data-state={truncate ? 'instant-open' : 'closed'}>
				"{children}"
			</TooltipContent>
		</Tooltip>
	)
}
