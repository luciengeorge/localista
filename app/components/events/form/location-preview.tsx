import {AspectRatio} from '@/components/ui/aspect-ratio'
import {MapsIcon} from '@hugeicons/react'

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
	const mapZoom = 15
	const hasCoords = latitude.value && longitude.value
	mapLink = `https://www.google.com/maps/embed/v1/place?key=${googleMapsAPIKey}&q=${encodeURIComponent(addressParts)}${hasCoords ? `&center=${latitude.value},${longitude.value}` : ''}&zoom=${mapZoom}`
	return (
		<AspectRatio
			ratio={16 / 9}
			className="w-full h-full rounded-lg overflow-hidden border bg-accent mt-2"
		>
			{addressPresent ? (
				<iframe
					width="100%"
					height="100%"
					style={{border: 0}}
					src={mapLink}
					allowFullScreen
					title={`Map of event address: ${street.value}, ${city.value}, ${state.value}, ${postalCode.value}, ${country.value}`}
					aria-label={`Map showing address: ${street.value}, ${city.value}, ${state.value}, ${postalCode.value}, ${country.value}`}
				/>
			) : (
				<p className="size-full flex items-center gap-x-3 justify-center text-muted-foreground text-xl uppercase font-medium">
					<MapsIcon className="size-8" />
					<span className="text-inherit">No address set</span>
				</p>
			)}
		</AspectRatio>
	)
}
