import ogs from 'open-graph-scraper'
import {data} from 'react-router'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import type {Route} from './+types/links'

const LinkSchema = z
	.string()
	.url()
	.regex(/^(https?):\/\/(?=.*\.[a-z]{2,})[^\s$.?#].[^\s]*$/i, {
		message: 'Invalid URL',
	})
	.transform(value => value.toLowerCase().trim())

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)

	const url = new URL(request.url)
	const searchParams = url.searchParams
	const href = searchParams.get('href')
	const parsedhref = LinkSchema.safeParse(href)
	if (!href || !parsedhref.success) {
		return data(
			{
				status: 'error',
				error: 'No href provided',
			} as const,
			{status: 400},
		)
	}

	try {
		const response = await ogs({url: href})
		return data({status: 'success', result: response.result} as const)
	} catch {
		return data(
			{
				status: 'error',
				error: 'Error fetching metadata',
			} as const,
			{status: 500},
		)
	}
}
