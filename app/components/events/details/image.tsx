import {type PreviewEventConfig} from '@/routes/events+/p.$id+'
import {shiftHexColor} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {useState} from 'react'

import {LocalistaEnvelope} from '@/components/icons/localista-envelope'
import {AspectRatio} from '@/components/ui/aspect-ratio'
import {getEventPlaceholderImageUrl} from '~/app/utils/events/events'
import {type EventProps} from './details'

interface EventImageProps {
	event: EventProps
	eventConfig?: PreviewEventConfig | null
	showPlaceholder?: boolean
}

export default function EventImage({
	event,
	eventConfig,
	showPlaceholder,
}: EventImageProps) {
	const [loaded, setLoaded] = useState(false)

	return event.image?.variants[0]?.url || event.placeholderImageNumber ? (
		<img
			src={
				event.image?.variants[0]?.url ||
				getEventPlaceholderImageUrl(event.placeholderImageNumber)
			}
			alt={event.title}
			onLoad={() => setLoaded(true)}
			loading="lazy"
			className={cn('mx-auto border rounded-lg w-full', {
				'animate-bg-pulse': !loaded,
			})}
			style={{
				borderColor: eventConfig?.bgColor
					? shiftHexColor(eventConfig.bgColor, 30)
					: '',
			}}
		/>
	) : showPlaceholder ? (
		<AspectRatio ratio={16 / 9} className="w-full h-full">
			<div className="flex items-center justify-center w-full h-full border border-muted rounded-lg bg-accent">
				<LocalistaEnvelope className="size-1/4" />
			</div>
		</AspectRatio>
	) : null
}
