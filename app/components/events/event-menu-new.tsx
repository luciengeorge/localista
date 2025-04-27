import {LinkBackwardIcon} from '@hugeicons/react'
import {Event} from '@prisma/client'
import {TruncatedText} from '~/components/truncated_text'
import {Link} from '~/components/ui/link'
import {useIsMobile} from '~/hooks/use-mobile'
import {getSemanticEventTypeName} from '~/utils/events/events'
import {cn} from '~/utils/misc/misc'

interface EventMenuProps {
	event: Pick<Event, 'id' | 'title' | 'type'>
}

export default function EventMenu({event}: EventMenuProps) {
	const isMobile = useIsMobile()

	return (
		<div className="w-full flex items-center justify-between -mt-4">
			<Link
				to={`/events`}
				size="xs"
				className={cn(
					'flex items-center !gap-x-1 group text-xs text-muted-foreground fill-muted-foreground hover:fill-primary',
				)}
			>
				<LinkBackwardIcon className="size-3 fill-inherit" />
				All Events
			</Link>
			<div className="flex flex-row items-center gap-x-2">
				<h2 className="!my-0 text-xs md:text-sm whitespace-nowrap">
					<TruncatedText maxLength={isMobile ? 10 : 15} text={event.title} />
				</h2>
				<span className="text-xxs text-muted-foreground whitespace-nowrap uppercase mt-[2px]">
					{getSemanticEventTypeName(event.type)} Event
				</span>
			</div>
		</div>
	)
}
