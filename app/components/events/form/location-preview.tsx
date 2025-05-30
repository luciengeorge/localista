import {AspectRatio} from '@/components/ui/aspect-ratio'

type useInputControlType = {
	value: string | undefined
	change: React.Dispatch<React.SetStateAction<string | undefined>>
	focus: () => void
	blur: () => void
}

interface LocationPreviewProps {
	addressControl: {
		street: useInputControlType
		street2: useInputControlType
		city: useInputControlType
		state: useInputControlType
		postalCode: useInputControlType
		country: useInputControlType
		latitude: useInputControlType
		longitude: useInputControlType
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
			className="relative w-full h-full rounded-lg overflow-hidden border bg-accent mt-2"
		>
			{!addressPresent ? (
				<div className="absolute top-0 left-0 w-full h-full bg-black/50">
					<div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-4 bg-accent rounded-lg font-heading normal-case text-center">
						Will load when you add an address :) !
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
				aria-description={
					addressPresent
						? `Map showing address: ${street.value}, ${city.value}, ${state.value}, ${postalCode.value}, ${country.value}`
						: 'Map showing default location (no event address set)'
				}
			/>
		</AspectRatio>
	)
}
