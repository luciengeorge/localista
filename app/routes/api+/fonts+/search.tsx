import {parseWithZod} from '@conform-to/zod'
import {
	type ActionFunctionArgs,
	unstable_data as data,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import ky from 'ky'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/csrf.server'

const QuerySchema = z.object({
	query: z.string().optional(),
})

const FamiliesResponseSchema = z.record(z.string(), z.string())

async function getFontResults(query: string) {
	try {
		if (query === '') {
			return {
				status: 'success',
				results: [],
				extra: 0,
			}
		}

		const availableFamiliesResponse = await ky
			.get('https://api.fontsource.org/fontlist?family')
			.json<z.infer<typeof FamiliesResponseSchema>>()

		const allMatchedFamilies = Object.values(availableFamiliesResponse).filter(
			family => family.toLowerCase().includes(query.toLowerCase()),
		)

		const firstMatchedFamilies = Object.values(availableFamiliesResponse)
			.filter(family => family.toLowerCase().includes(query.toLowerCase()))
			.slice(0, 5)

		return {
			status: 'success',
			results: firstMatchedFamilies,
			extra: allMatchedFamilies.length - firstMatchedFamilies.length,
		}
	} catch {
		return {
			status: 'error',
			results: [],
			extra: 0,
		}
	}
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return redirect('/')
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)

	const submission = parseWithZod(formData, {schema: QuerySchema})
	if (submission.status !== 'success') {
		return data({status: 'error', results: [], extra: 0} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const fontResultsData = await getFontResults(submission.value.query ?? '')

	return data({...fontResultsData, status: 'success'} as const, {
		status: fontResultsData.status === 'success' ? 200 : 500,
	})
}
