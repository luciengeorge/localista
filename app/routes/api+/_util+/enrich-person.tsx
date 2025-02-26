import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {data} from '@remix-run/react'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {validatePostRequest} from '~/utils/forms.server'

const FormSchema = z.object({
	firstName: z.string(),
	lastName: z.string(),
	company: z.string().optional(),
})

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)

	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: FormSchema})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: 400,
		})
	}

	const {firstName, lastName, company} = submission.value

	const url = `https://api.apollo.io/api/v1/people/match?first_name=${firstName}&last_name=${lastName}&organization_name=${company}`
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
		return data({status: 'error', result: await response.json()} as const, {
			status: response.status,
		})
	}

	const result = await response.json()

	return data({status: 'success', result} as const, {
		status: response.status,
	})
}
