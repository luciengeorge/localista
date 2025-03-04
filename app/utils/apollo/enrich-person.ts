import {z} from 'zod'
const ResponseDataSchema = z.object({
	person: z.object({
		first_name: z.string(),
		last_name: z.string(),
		email: z.string().transform(v => v || null),
		email_status: z.string().nullable(),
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
	companyName,
}: {
	firstName: string
	lastName: string
	email?: string
	companyName?: string
}) {
	const url = `https://api.apollo.io/api/v1/people/match?first_name=${firstName}&last_name=${lastName}&email=${email}&organization_name=${companyName}`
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
		return null
	}

	const data = await response.json()
	console.log({rawResponseData: data})
	const dataParse = ResponseDataSchema.safeParse(data)

	if (dataParse.success) {
		console.log('enriched data:', dataParse.data)
		return dataParse.data
	} else {
		// console.log({data})
		// console.error('dataParse error', dataParse.error)
		return null
	}
}
