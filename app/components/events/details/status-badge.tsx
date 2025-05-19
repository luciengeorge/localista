import {Badge} from '@/components/ui/badge'
import {type EventProps} from './details'

interface EventStatusBadgeProps {
	event: Pick<EventProps, 'draft' | 'cancelledAt'>
}

export default function EventStatusBadge({event}: EventStatusBadgeProps) {
	return (
		<Badge
			className="w-fit"
			variant={
				event.cancelledAt
					? 'destructive'
					: event.draft
						? 'secondary'
						: 'success'
			}
		>
			{event.cancelledAt ? 'cancelled' : event.draft ? 'draft' : 'live'}
		</Badge>
	)
}
