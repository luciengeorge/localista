import {isAfter} from 'date-fns'
import {Link} from '~/components/ui/link'
import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {logEventEvent} from '~/utils/analytics/openpanel/openpanel-events.client'
import {getEventConfigComponentProps} from '~/utils/events/event-config'
import {getContrastingColor} from '~/utils/misc/colors'
import {cn} from '~/utils/misc/misc'
import {type EventProps} from './details'

interface RegisterRsvpLinkProps {
	event: EventProps
	eventConfig?: PreviewEventConfig | null
	token?: string | null
	registered?: boolean
}

export default function RegisterRsvpLink({
	event,
	eventConfig,
	token,
	registered,
}: RegisterRsvpLinkProps) {
	const eventEnded = isAfter(new Date(), event.endDate)

	const buttonEventConfigProps = getEventConfigComponentProps({
		type: 'button',
		eventConfig,
	})

	return (
		<Link
			to={
				eventEnded || !event.form
					? ''
					: `/events/p/${event.id}/register${token ? `?token=${token}` : ''}`
			}
			prefetch="intent"
			variant="default"
			size="default"
			className={cn(buttonEventConfigProps.className, 'flex-1')}
			{...buttonEventConfigProps.props}
			suppressHydrationWarning
			onClick={() => {
				logEventEvent({
					eventName: `${registered ? 'update_rsvp' : 'register'}_click`,
					eventId: event.id,
				})
			}}
			style={{
				...buttonEventConfigProps.props.style,
				color: eventConfig?.btnColor
					? getContrastingColor(eventConfig.btnColor, 'very high')
					: '',
			}}
		>
			{registered
				? 'Update my RSVP'
				: eventEnded || !event.form
					? 'Registration Closed'
					: 'Register'}
		</Link>
	)
}
