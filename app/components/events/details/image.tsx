import {useState} from 'react'
import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {shiftHexColor} from '~/utils/misc/colors'
import {cn} from '~/utils/misc/misc'

import {type EventProps} from './details'

interface EventImageProps {
	event: EventProps
	eventConfig?: PreviewEventConfig | null
}

export default function EventImage({event, eventConfig}: EventImageProps) {
	const [loaded, setLoaded] = useState(false)

	return event.image?.variants[0].url ? (
		<img
			src={event.image.variants[0].url}
			alt={event.title}
			onLoad={() => setLoaded(true)}
			loading="lazy"
			className={cn(
				'mx-auto border rounded-lg w-full max-h-[300px] object-cover',
				{
					'animate-bg-pulse': !loaded,
				},
			)}
			style={{
				borderColor: eventConfig?.bgColor
					? shiftHexColor(eventConfig.bgColor, 30)
					: '',
			}}
		/>
	) : null
}
