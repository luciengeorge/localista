import {type PreviewEventConfig} from '@/routes/events+/p.$id+'
import {
	getEventConfigComponentProps,
	RelativeFontSizeValuesByType,
} from '@/utils/events/event-config'
import {cn} from '@/utils/misc/misc'
import {convert} from 'html-to-text'
import {type EventProps} from '.'

interface EventDescriptionProps {
	event: EventProps
	eventConfig?: PreviewEventConfig | null
}

export default function EventDescription({
	event,
	eventConfig,
}: EventDescriptionProps) {
	const textEventConfigProps = getEventConfigComponentProps({
		type: 'text',
		eventConfig,
	})

	console.log(event.description)

	return (
		<>
			<style>
				{`
          .event-description p, strong {
            color: ${eventConfig?.textColor} !important;
            font-size: ${RelativeFontSizeValuesByType['text'].toPX}px !important;
          }
        `}
			</style>
			{event.description && convert(event.description) ? (
				<article
					className={cn(
						textEventConfigProps.className,
						'event-description prose-body prose float-left lg:prose-xl [&>p]:leading-6',
					)}
					dangerouslySetInnerHTML={{
						__html: event.description,
					}}
				/>
			) : (
				<article
					className={cn(
						textEventConfigProps.className,
						'italic text-accent-foreground',
					)}
				>
					No description provided
				</article>
			)}
		</>
	)
}
