import {cn} from '~/utils/misc'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from './ui/hybrid-tooltip'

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
		<HybridTooltip>
			<HybridTooltipTrigger asChild>
				<span {...props} className={cn('text-inherit', props.className)}>
					{truncate ? text.slice(0, maxLength) + '...' : text}
				</span>
			</HybridTooltipTrigger>
			<HybridTooltipContent data-state={truncate ? 'instant-open' : 'closed'}>
				"{text}"
			</HybridTooltipContent>
		</HybridTooltip>
	)
}
