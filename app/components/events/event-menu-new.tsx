import {LinkBackwardIcon} from '@hugeicons/react'
import {Event} from '@prisma/client'
import {useLocation} from 'react-router'
import {TruncatedText} from '~/components/truncated_text'
import {Link} from '~/components/ui/link'
import {ScrollArea} from '~/components/ui/scroll-area'
import {useIsMobile} from '~/hooks/use-mobile'
import {getSemanticEventTypeName} from '~/utils/events/events'
import {cn} from '~/utils/misc/misc'

interface EventMenuProps {
	event: Pick<Event, 'id' | 'title' | 'type'>
}

export default function EventMenu({event}: EventMenuProps) {
	const {pathname} = useLocation()
	const isMobile = useIsMobile()

	return (
		<div className="sticky top-0 left-0 bg-white z-20 w-full flex flex-col md:flex-row md:items-center md:justify-center gap-x-12 border-b -mt-4 py-2 mb-4">
			<div className="flex items-center w-full md:absolute md:top-1/2 md:-translate-y-1/2 md:left-0 justify-between">
				<Link
					to={`/events`}
					prefetch="intent"
					className={cn(
						'flex items-center !gap-x-1 group text-xs text-muted-foreground fill-muted-foreground hover:fill-primary',
					)}
				>
					<LinkBackwardIcon className="size-3 fill-inherit" />
					All Events
				</Link>
				<div className="flex flex-row items-center md:items-start gap-x-4 md:flex-col">
					<h2 className="!my-0 text-xs md:text-sm whitespace-nowrap">
						<TruncatedText maxLength={isMobile ? 10 : 15} text={event.title} />
					</h2>
					<span className="text-xxs md:text-xs text-muted-foreground whitespace-nowrap">
						{getSemanticEventTypeName(event.type)} Event
					</span>
				</div>
			</div>

			<ScrollArea className="-mb-2" dir="ltr">
				<div className="flex items-center gap-x-1 md:gap-x-3">
					<Link
						to={`/events/${event.id}/pages/landing`}
						prefetch="intent"
						className={cn('text-sm md:!text-base', {
							'!text-foreground underline': pathname.includes('landing'),
						})}
					>
						Events Page
					</Link>
					<Link
						to={`/events/${event.id}/pages/form`}
						prefetch="intent"
						className={cn('text-sm md:!text-base', {
							'!text-foreground underline': pathname.includes('form'),
						})}
					>
						Forms
					</Link>
					<Link
						to={`/events/${event.id}/guests`}
						prefetch="intent"
						className={cn('text-sm md:!text-base', {
							'!text-foreground underline': pathname.includes('guests'),
						})}
					>
						Guests
					</Link>
					<Link
						to={`/events/${event.id}/communication/summary`}
						prefetch="intent"
						className={cn('text-sm md:text-base', {
							'!text-foreground underline': pathname.includes('communication'),
						})}
					>
						Communications
					</Link>
					<Link
						to={`/events/${event.id}/analytics`}
						prefetch="intent"
						className={cn('text-sm md:text-base', {
							'!text-foreground underline': pathname.includes('analytics'),
						})}
					>
						Analytics
					</Link>
				</div>
			</ScrollArea>
		</div>
	)
}
