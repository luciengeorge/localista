import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs, data} from '@remix-run/node'
import ky from 'ky'
import {type Font} from 'types/fonts'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/csrf.server'
import {getFontInfo} from '~/utils/fonts'
import {redirectWithToast} from '~/utils/toast.server'

const QuerySchema = z.object({
	query: z.string().optional(),
})

const FamiliesResponseSchema = z.record(z.string(), z.string())

type getFontResultsResponse = Promise<{
	status: 'success' | 'error'
	results: Font[]
	hiddenResults: number
}>

async function getFontResults(query: string): getFontResultsResponse {
	try {
		if (query === '') {
			return {
				status: 'success',
				results: [],
				hiddenResults: 0,
			}
		}

		const availableFamilyNamesResponse = await ky
			.get('https://api.fontsource.org/fontlist?family')
			.json<z.infer<typeof FamiliesResponseSchema>>()

		const allMatchedFamilyNames = Object.values(
			availableFamilyNamesResponse,
		).filter(family => family.toLowerCase().includes(query.toLowerCase()))

		const firstNFamilyNames = Object.values(allMatchedFamilyNames)
			.filter(family => family.toLowerCase().includes(query.toLowerCase()))
			.slice(0, 5)

		const firstNFamilies = (
			await Promise.all(
				firstNFamilyNames.map(fontName => getFontInfo(fontName)),
			)
		).map(font => ({
			name: font.family,
			style: font.category as 'serif' | 'sans-serif',
		}))

		return {
			status: 'success',
			results: firstNFamilies,
			hiddenResults: allMatchedFamilyNames.length - firstNFamilyNames.length,
		}
	} catch {
		return {
			status: 'error',
			results: [],
			hiddenResults: 0,
		}
	}
}

export async function loader() {
	return redirectWithToast('/', {
		status: 'error',
		title: 'Access Denied',
		description: 'You do not have access to this page.',
	})
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)

	const submission = parseWithZod(formData, {schema: QuerySchema})
	if (submission.status !== 'success') {
		return data({status: 'error', results: [], hiddenResults: 0} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const fontResultsData = await getFontResults(submission.value.query ?? '')

	return data({...fontResultsData, status: 'success'} as const, {
		status: fontResultsData.status === 'success' ? 200 : 500,
	})
}
