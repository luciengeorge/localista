import {z} from 'zod'
const ResponseDataSchema = z.object({
	person: z.object({
		first_name: z.string(),
		last_name: z.string(),
		email: z.string(),
		email_status: z.string(),
		extrapolated_email_confidence: z.number().nullable(),
		title: z.string().nullable(),
		organization: z.object({
			name: z.string(),
		}),
		photo_url: z.string(),
	}),
})

export async function enrichPerson({
	firstName,
	lastName,
	email,
	company,
}: {
	firstName: string
	lastName: string
	email?: string
	company?: string
}) {
	const url = `https://api.apollo.io/api/v1/people/match?first_name=${firstName}&last_name=${lastName}&email=${email}&organization_name=${company}`
	const options = {
		method: 'POST',
		headers: {
			accept: 'application/json',
			'Cache-Control': 'no-cache',
			'Content-Type': 'application/json',
			'x-api-key': process.env.APOLLO_API_KEY,
		},
	}

	const response = await fetch(url, options)

	if (!response.ok) {
		console.error('Error fetching data from Apollo API', response)
		return null
	}

	const data = await response.json()
	const dataParse = ResponseDataSchema.safeParse(data)

	if (dataParse.success) {
		return dataParse.data
	} else {
		return null
	}
}
