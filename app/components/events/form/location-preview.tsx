import {AspectRatio} from '@/components/ui/aspect-ratio'
import {type InputControlType} from '~/app/types/conform'

interface LocationPreviewProps {
	addressControl: {
		street: InputControlType
		street2: InputControlType
		city: InputControlType
		state: InputControlType
		postalCode: InputControlType
		country: InputControlType
		latitude: InputControlType
		longitude: InputControlType
	}
	googleMapsAPIKey?: string
}

export function LocationPreview({
	addressControl,
	googleMapsAPIKey,
}: LocationPreviewProps) {
	const {
		street,
		street2,
		city,
		state,
		postalCode,
		country,
		latitude,
		longitude,
	} = addressControl

	const addressPresent = !!street.value || !!street2.value

	const addressParts = [
		street.value ?? street2.value,
		city.value,
		state.value,
		postalCode.value,
		country.value,
	]
		.filter(Boolean)
		.join(', ')

	let mapLink: string = ''
	const hasCoords = latitude.value && longitude.value
	mapLink = addressPresent
		? `https://www.google.com/maps/embed/v1/place?key=${googleMapsAPIKey}&q=${encodeURIComponent(addressParts)}${hasCoords ? `&center=${latitude.value},${longitude.value}` : ''}&zoom=15`
		: `https://www.google.com/maps/embed/v1/place?key=${googleMapsAPIKey}&q=${encodeURIComponent('48.861893697026545,2.3589422802120166')}&center=48.861893697026545,2.3589422802120166&zoom=13&maptype=roadmap`
	return (
		<AspectRatio
			ratio={16 / 9}
			className="relative mt-2 h-full w-full overflow-hidden rounded-lg border bg-accent"
		>
			{!addressPresent ? (
				<div className="absolute left-0 top-0 h-full w-full bg-black/50">
					<div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-accent p-4 text-center font-medium">
						No address yet? Pop one in and we'll map it out for you.
					</div>
				</div>
			) : null}
			<iframe
				width="100%"
				height="100%"
				style={{border: 0}}
				src={mapLink}
				allowFullScreen
				title={
					addressPresent
						? `Map of event address: ${street.value}, ${city.value}, ${state.value}, ${postalCode.value}, ${country.value}`
						: 'Map of default location (no event address set)'
				}
				aria-label={
					addressPresent
						? `Map showing address: ${street.value}, ${city.value}, ${state.value}, ${postalCode.value}, ${country.value}`
						: 'Map showing default location (no event address set)'
				}
			/>
		</AspectRatio>
	)
}
