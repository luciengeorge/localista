import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {cn} from '~/utils/misc/misc'
import EventLogoForm from './details/event-logo-form'

interface EventLogoProps {
	eventId: string
	eventLogoAdded: boolean
	eventLogoUrl?: string
	eventConfig?: PreviewEventConfig | null
	isEventAdmin?: boolean
	className?: string
}

export const eventLogoSizePx = 65

export default function EventLogo({
	eventId,
	eventLogoAdded,
	eventLogoUrl,
	eventConfig,
	isEventAdmin,
	className,
}: EventLogoProps) {
	return (
		<div className={cn(className)}>
			{isEventAdmin ? (
				<EventLogoForm
					eventId={eventId}
					eventLogoAdded={eventLogoAdded}
					eventLogoUrl={eventLogoUrl}
					size={eventLogoSizePx}
				/>
			) : eventLogoUrl ? (
				<img
					src={eventLogoUrl}
					alt="Custom event logo"
					className="rounded-md object-cover"
					style={{
						width: `${eventLogoSizePx}px`,
						height: `${eventLogoSizePx}px`,
					}}
				/>
			) : null}
		</div>
	)
}
