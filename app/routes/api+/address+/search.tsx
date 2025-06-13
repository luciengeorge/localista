import {type ComboboxRecord} from '@/components/forms'
import {requireUser} from '@/utils/auth/auth.server'
import {validateCSRF} from '@/utils/cookies/csrf.server'
import {parseWithZod} from '@conform-to/zod'
import ky from 'ky'
import {data, redirect} from 'react-router'
import {z} from 'zod'
import type {Route} from './+types/search'

const QuerySchema = z.object({
	query: z.string().optional(),
})

const PredictionSchema = z.object({
	description: z.string(),
	place_id: z.string(),
})

const ResponseSchema = z.object({
	predictions: z.array(PredictionSchema),
	status: z.string(),
})

async function getPredictions(query?: string) {
	try {
		if (!query) {
			return {
				status: 'success',
				predictions: [],
			}
		}

		const response = await ky
			.get('https://maps.googleapis.com/maps/api/place/autocomplete/json', {
				searchParams: {
					input: query,
					key: process.env.GOOGLE_PLACES_SERVER_API_KEY,
					fields: 'description,place_id',
				},
			})
			.json()

		console.log({searchResponse: response})

		const parsedResponse = ResponseSchema.parse(response)

		return {
			status: 'success',
			predictions: parsedResponse.predictions.map(prediction => ({
				value: prediction.place_id,
				name: prediction.description,
			})),
		}
	} catch {
		return {
			status: 'error',
			predictions: [],
		}
	}
}

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)

	return redirect('/')
}

export async function action({request}: Route.ActionArgs) {
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)

	const submission = parseWithZod(formData, {schema: QuerySchema})
	if (submission.status !== 'success') {
		return data(
			{status: 'error', predictions: [] as ComboboxRecord[]} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}
	const predictionsData = await getPredictions(submission.value.query)
	return data(predictionsData, {
		status: predictionsData.status === 'success' ? 200 : 500,
	})
}
