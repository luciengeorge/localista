import {requireUser} from '@/utils/auth/auth.server'
import {validateCSRF} from '@/utils/cookies/csrf.server'
import {prisma} from '@/utils/data/db.server'
import {parseWithZod} from '@conform-to/zod'
import {data, redirect} from 'react-router'
import {z} from 'zod'
import {type FontInfo} from '~/prisma/client'
import type {Route} from './+types/searchOne'

const QuerySchema = z.object({
	query: z.string().optional(),
})

type getFontResultResponse = Promise<{
	status: 'success' | 'error'
	result: FontInfo | null
}>

async function getFontResult(query: string): getFontResultResponse {
	try {
		if (query === '') {
			return {
				status: 'success',
				result: null,
			}
		}

		const matchedFont = await prisma.fontInfo.findFirst({
			where: {
				family: {
					contains: query,
					mode: 'insensitive',
				},
			},
		})

		return {
			status: 'success',
			result: matchedFont,
		}
	} catch {
		return {
			status: 'error',
			result: null,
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
		return data({status: 'error', results: null} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const fontResultData = await getFontResult(submission.value.query ?? '')

	return data({...fontResultData, status: 'success'} as const, {
		status: fontResultData.status === 'success' ? 200 : 500,
	})
}
