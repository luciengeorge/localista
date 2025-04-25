import {Link} from 'react-router'
import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {getEventConfigComponentProps} from '~/utils/events/event-config'
import {getContrastingColor} from '~/utils/misc/colors'
import {cn} from '~/utils/misc/misc'
import {buttonVariants} from '../../ui/button'
import {type EventProps} from './details'

interface EventPreviewActionsProps {
	event: EventProps
	eventConfig?: PreviewEventConfig | null
}

export default function EventPreviewActions({
	event,
	eventConfig,
}: EventPreviewActionsProps) {
	const buttonEventConfigProps = getEventConfigComponentProps({
		type: 'button',
		eventConfig,
	})

	return (
		<div className="w-full grid grid-cols-1 md:grid-cols-2 gap-2">
			<Link
				to={`/events/p/${event.id}`}
				className={cn(
					buttonVariants({variant: 'default'}),
					buttonEventConfigProps.className,
				)}
				prefetch="intent"
			>
				Preview event page
			</Link>
			<Link
				to={`/events/${event.id}?share=true`}
				className={cn(
					buttonVariants({variant: 'primary'}),
					buttonEventConfigProps.className,
					'flex-1',
				)}
				{...buttonEventConfigProps.props}
				style={{
					...buttonEventConfigProps.props.style,
					color: eventConfig?.btnColor
						? getContrastingColor(eventConfig.btnColor, 'very high')
						: '',
				}}
				suppressHydrationWarning
			>
				Share event
			</Link>
		</div>
	)
}
