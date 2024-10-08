import {parseWithZod} from '@conform-to/zod'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	json,
	redirect,
} from '@remix-run/node'
import ky from 'ky'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'

const BodySchema = z.object({
	placeId: z.string(),
})

const LocationSchema = z.object({
	latitude: z.number(),
	longitude: z.number(),
})

const AddressComponentSchema = z.object({
	longText: z.string(),
	shortText: z.string(),
	types: z.array(z.string()),
	languageCode: z.string(),
})

const ResponseSchema = z.object({
	id: z.string(),
	addressComponents: z.array(AddressComponentSchema),
	location: LocationSchema,
})

async function getPlaceDetails(placeId: string) {
	try {
		const response = await ky
			.get(`https://places.googleapis.com/v1/places/${placeId}`, {
				searchParams: {
					key: process.env.GOOGLE_MAPS_API_KEY,
					fields: 'address_components,location,id',
				},
			})
			.json<z.infer<typeof ResponseSchema>>()
		const streetNumber = response.addressComponents.find(component =>
			component.types.includes('street_number'),
		)?.shortText
		const route = response.addressComponents.find(component =>
			component.types.includes('route'),
		)?.shortText
		const subpremise = response.addressComponents.find(component =>
			component.types.includes('subpremise'),
		)?.shortText
		const city = response.addressComponents.find(
			component =>
				component.types.includes('locality') ||
				component.types.includes('postal_town'),
		)?.longText
		const state = response.addressComponents.find(component =>
			component.types.includes('administrative_area_level_1'),
		)?.longText
		const postalCode = response.addressComponents.find(component =>
			component.types.includes('postal_code'),
		)?.longText
		const country = response.addressComponents.find(component =>
			component.types.includes('country'),
		)?.longText

		const street = (
			city && country
				? [streetNumber, route].join(' ').replace(city, '').replace(country, '')
				: [streetNumber, route].join(' ')
		).trim()

		return json(
			{
				status: 'success',
				address: {
					placeId: response.id,
					street,
					street2: subpremise,
					city,
					state,
					postalCode,
					country,
					latitude: response.location.latitude,
					longitude: response.location.longitude,
				},
			} as const,
			{status: 200},
		)
	} catch {
		return json({status: 'error', address: null} as const, {status: 500})
	}
}

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	return redirect('/')
})

export const action = defineAction(async ({request}) => {
	await requireUser(request)

	const formData = await request.formData()
	const submission = parseWithZod(formData, {schema: BodySchema})
	if (submission.status !== 'success') {
		return json({status: 'error', address: null} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	return await getPlaceDetails(submission.value.placeId)
})
