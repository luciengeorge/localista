import {invariantResponse} from '@epic-web/invariant'
import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'

const SlugSchema = z.enum([
	'instagram',
	'email',
	'whatsapp',
	'linkedin',
	'telegram',
	'twitter',
])

export const handle = {
	breadcrumb: ({slug}: {slug: string}) => <span>{slug}</span>,
}

export const loader = defineLoader(async ({request, params}) => {
	await requireUser(request)

	const slug = params.slug
	const result = SlugSchema.safeParse(slug)
	invariantResponse(result.success, 'Invalid slug', {status: 400})

	return {slug: result.data}
})

export default function Template() {}
