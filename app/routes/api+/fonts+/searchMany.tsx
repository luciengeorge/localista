import {requireUser} from '@/utils/auth/auth.server'
import {validateCSRF} from '@/utils/cookies/csrf.server'
import {prisma} from '@/utils/data/db.server'
import {parseWithZod} from '@conform-to/zod'
import {data, redirect} from 'react-router'
import {z} from 'zod'
import {type FontInfo} from '~/prisma/client'
import type {Route} from './+types/searchMany'

const QuerySchema = z.object({
	query: z.string().optional(),
})

type getFontResultsResponse = Promise<{
	status: 'success' | 'error'
	results: FontInfo[]
}>

async function getFontResults(query: string): getFontResultsResponse {
	try {
		if (query === '') {
			return {
				status: 'success',
				results: [],
			}
		}

		const matchedFonts = await prisma.fontInfo.findMany({
			where: {
				family: {
					contains: query,
					mode: 'insensitive',
				},
			},
		})

		return {
			status: 'success',
			results: matchedFonts,
		}
	} catch {
		return {
			status: 'error',
			results: [],
		}
	}
}

export async function loader() {
	return redirect('/')
}

export async function action({request}: Route.ActionArgs) {
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)

	const submission = parseWithZod(formData, {schema: QuerySchema})
	if (submission.status !== 'success') {
		return data({status: 'error', results: []} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const fontResultsData = await getFontResults(submission.value.query ?? '')

	return data({...fontResultsData, status: 'success'} as const, {
		status: fontResultsData.status === 'success' ? 200 : 500,
	})
}
