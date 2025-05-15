import {convert} from 'html-to-text'
import {
	type PreviewEventConfig,
	type RelativeFontSizeValues,
} from '~/routes/events+/p.$id+'
import {RelativeFontSizeValuesByType} from '~/routes/events+/p.$id+/register'
import {getEventConfigComponentProps} from '~/utils/events/event-config'
import {cn} from '~/utils/misc/misc'
import {type EventProps} from './details'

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

	return (
		<>
			<style>
				{`
          .event-description p, strong {
            color: ${eventConfig?.textColor} !important;
            font-size: ${
							RelativeFontSizeValuesByType.text[
								(eventConfig?.textFontSize ??
									'normal') as keyof RelativeFontSizeValues
							].toPX
						}px !important;
          }
        `}
			</style>
			{event.description && convert(event.description) ? (
				<article
					className={cn(
						textEventConfigProps.className,
						'event-description prose prose-body lg:prose-xl [&>p]:leading-6 float-left',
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
