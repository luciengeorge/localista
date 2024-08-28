import {unstable_defineLoader as defineLoader, json} from '@remix-run/node'
import ogs from 'open-graph-scraper'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'

const LinkSchema = z
	.string()
	.url()
	.regex(/^(https?):\/\/(?=.*\.[a-z]{2,})[^\s$.?#].[^\s]*$/i, {
		message: 'Invalid URL',
	})
	.transform(value => value.toLowerCase().trim())

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	const url = new URL(request.url)
	const searchParams = url.searchParams
	const href = searchParams.get('href')
	const parsedhref = LinkSchema.safeParse(href)
	if (!href || !parsedhref.success) {
		return json(
			{
				status: 'error',
				error: 'No href provided',
			} as const,
			{status: 400},
		)
	}

	try {
		const response = await ogs({url: href})
		return json({status: 'success', result: response.result} as const)
	} catch {
		return json(
			{
				status: 'error',
				error: 'Error fetching metadata',
			} as const,
			{status: 500},
		)
	}
})
