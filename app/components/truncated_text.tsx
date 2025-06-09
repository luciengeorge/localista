import {cn} from '@/utils/misc/misc'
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
				<span {...props} className={cn('c-text-inherit', props.className)}>
					{truncate ? text.slice(0, maxLength) + '...' : text}
				</span>
			</HybridTooltipTrigger>
			<HybridTooltipContent hidden={!truncate}>{text}</HybridTooltipContent>
		</HybridTooltip>
	)
}
