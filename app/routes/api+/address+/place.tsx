import {parseWithZod} from '@conform-to/zod'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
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
	plusCode: z
		.object({
			globalCode: z.string(),
			compoundCode: z.string(),
		})
		.optional(),
})

async function getPlaceDetails(placeId: string) {
	try {
		const response = await ky
			.get(`https://places.googleapis.com/v1/places/${placeId}`, {
				searchParams: {
					key: process.env.GOOGLE_MAPS_API_KEY,
					fields: 'address_components,location,id,plusCode',
				},
			})
			.json<z.infer<typeof ResponseSchema>>()
		console.log(JSON.stringify(response, null, 2))
		const streetNumber = response.addressComponents.find(component =>
			component.types.includes('street_number'),
		)?.shortText
		const compoundCode = response.plusCode?.compoundCode
		const globalCode = response.plusCode?.globalCode
		const route = response.addressComponents.find(component =>
			component.types.includes('route'),
		)?.shortText
		const subpremise = response.addressComponents.find(component =>
			component.types.includes('subpremise'),
		)?.shortText
		const city = response.addressComponents.find(
			component =>
				component.types.includes('locality') ||
				component.types.includes('political') ||
				component.types.includes('postal_town') ||
				component.types.includes('administrative_area_level_2'),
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
			city && country && streetNumber
				? [streetNumber, route].join(' ').replace(city, '').replace(country, '')
				: streetNumber
					? [streetNumber, route].join(' ')
					: route || compoundCode || globalCode || ''
		).trim()

		return data(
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
		return data({status: 'error', address: null} as const, {status: 500})
	}
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return redirect('/')
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)

	const formData = await request.formData()
	const submission = parseWithZod(formData, {schema: BodySchema})
	if (submission.status !== 'success') {
		return data({status: 'error', address: null} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	return await getPlaceDetails(submission.value.placeId)
}
