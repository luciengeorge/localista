import {useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {
	type RelativeFontSizeValues,
	RelativeFontSizeValuesByType,
	type loader as eventLoader,
} from '~/routes/events+/p.$id+'
import {formatAddress} from '~/utils/events/events'
import {cn} from '~/utils/misc/misc'
import {CalendarDropdown} from '../calendar-dropdown'
import {AspectRatio} from '../ui/aspect-ratio'
import {EventAddress} from './event-address'

export function EventTimeAndLocation({className}: {className?: string}) {
	const {event, apiKey} = useLoaderData<typeof eventLoader>()
	const eventConfig = event.eventConfig
	const [mapLoaded, setMapLoaded] = useState(false)
	const address = event.address
		? formatAddress(event.address, {street: true})
		: null

	const addressDetails = event.address
		? formatAddress(event.address, {
				street: false,
				street2: false,
				city: true,
				state: true,
				postalCode: true,
				country: true,
			})
		: null
	return (
		<div className={className}>
			<div>
				<CalendarDropdown
					event={event}
					showLocation={event.eventConfig?.showLocation ?? true}
				/>
				<EventAddress address={event.address} />
			</div>
			{address ? (
				<div className="flex flex-col gap-3">
					<h2
						className={cn(
							'text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3',
							RelativeFontSizeValuesByType.accent[
								(eventConfig?.accentFontSize ??
									'normal') as keyof RelativeFontSizeValues
							].toTailwindCn,
						)}
						style={
							eventConfig
								? {
										color: eventConfig.accentColor,
										fontFamily:
											eventConfig.accentFont !== 'default'
												? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
												: '',
									}
								: {}
						}
					>
						Location
					</h2>
					<div
						className="flex flex-col"
						style={
							eventConfig
								? {
										color: eventConfig.textColor,
										fontFamily:
											eventConfig.textFont !== 'default'
												? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
												: '',
									}
								: {}
						}
					>
						<p
							className={cn(
								'text-base font-semibold',
								RelativeFontSizeValuesByType.text[
									(eventConfig?.textFontSize ??
										'normal') as keyof RelativeFontSizeValues
								].toTailwindCn,
							)}
						>
							{address}
						</p>
						<p
							className={cn(
								RelativeFontSizeValuesByType.text[
									(eventConfig?.textFontSize ??
										'normal') as keyof RelativeFontSizeValues
								].toTailwindCn,
							)}
						>
							{addressDetails}
						</p>
					</div>
					<div className="flex flex-col gap-3">
						<AspectRatio ratio={2 / 1}>
							<iframe
								name="google-map"
								title="google-map"
								className={cn('w-full h-full rounded-md', {
									'animate-bg-pulse': !mapLoaded,
								})}
								style={{border: 0}}
								loading="lazy"
								onLoad={() => setMapLoaded(true)}
								allowFullScreen
								referrerPolicy="no-referrer-when-downgrade"
								src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodeURIComponent(address)}`}
							/>
						</AspectRatio>
					</div>
				</div>
			) : null}
		</div>
	)
}
