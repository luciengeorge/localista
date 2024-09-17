import {parseWithZod} from '@conform-to/zod'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	json,
	redirect,
} from '@remix-run/node'
import ky from 'ky'
import {z} from 'zod'
import {type ComboboxRecord} from '~/components/forms'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/csrf.server'

const QuerySchema = z.object({
	query: z.string(),
})

const PredictionSchema = z.object({
	description: z.string(),
	place_id: z.string(),
})

const ResponseSchema = z.object({
	predictions: z.array(PredictionSchema),
	status: z.string(),
})

async function getPredictions(query: string) {
	try {
		const response = await ky
			.get('https://maps.googleapis.com/maps/api/place/autocomplete/json', {
				searchParams: {
					input: query,
					key: process.env.GOOGLE_MAPS_API_KEY,
					fields: 'description,place_id',
				},
			})
			.json<z.infer<typeof ResponseSchema>>()

		return {
			status: 'success',
			predictions: response.predictions.map(prediction => ({
				id: prediction.place_id,
				value: prediction.place_id,
				name: prediction.description,
			})),
		}
	} catch {
		return {
			status: 'error',
			predictions: [] as ComboboxRecord[],
		}
	}
}

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	return redirect('/')
})

export const action = defineAction(async ({request}) => {
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)

	const submission = parseWithZod(formData, {schema: QuerySchema})
	if (submission.status !== 'success') {
		return json(
			{status: 'error', predictions: [] as ComboboxRecord[]} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}
	const predictionsData = await getPredictions(submission.value.query)
	return json({...predictionsData, status: 'success'} as const, {
		status: predictionsData.status === 'success' ? 200 : 500,
	})
})
