import {unstable_defineLoader as defineLoader} from '@vercel/remix'
import {requireUser} from '~/utils/auth.server'
import {fs, path} from '~/utils/files.server'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	const dirname = import.meta.dirname
	const csvFilePath = path.resolve(
		dirname,
		'..',
		'assets',
		'files',
		'contacts.csv',
	)

	const csvContent = await fs.readFile(csvFilePath, 'utf-8')
	return new Response(csvContent, {
		headers: {
			'Content-Type': 'text/csv',
			'Content-Disposition': 'attachment; filename="contacts.csv"',
			'Cache-Control': 'public, max-age=31536000, immutable',
		},
	})
})
