import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs, data} from '@remix-run/node'
import {type Font} from 'types/fonts'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {redirectWithToast} from '~/utils/toast.server'

const QuerySchema = z.object({
	query: z.string().optional(),
})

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

		const allMatchedFonts = await prisma.fontInfo.findMany({
			where: {
				family: {
					contains: query, // Case-insensitive substring match
					mode: 'insensitive', // Make the search case-insensitive
				},
			},
			select: {
				family: true,
				category: true,
			},
		})

		const firstMatchedFonts = allMatchedFonts.slice(0, 5)

		return {
			status: 'success',
			results: firstMatchedFonts.map(({family, category}) => ({
				name: family,
				style: category as 'serif' | 'sans-serif',
			})),
			hiddenResults: allMatchedFonts.length - firstMatchedFonts.length,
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
