import {cn} from '~/utils/misc'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

type TruncatedTextProps = React.ComponentPropsWithoutRef<'span'> & {
	text: string
	maxLength?: number
	children?: never
}

export function TruncatedText({
	maxLength = 30,
	text,
	...props
}: TruncatedTextProps) {
	const truncate = text.length > maxLength
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<span {...props} className={cn('text-inherit', props.className)}>
					{truncate ? text.slice(0, maxLength) + '...' : text}
				</span>
			</TooltipTrigger>
			<TooltipContent data-state={truncate ? 'instant-open' : 'closed'}>
				" {text} "
			</TooltipContent>
		</Tooltip>
	)
}
