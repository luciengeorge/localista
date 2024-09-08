// import {createReadableStreamFromReadable} from '@remix-run/node'
import {unstable_defineLoader as defineLoader, json} from '@vercel/remix'
// import {Readable} from 'stream'
// import {requireUser} from '~/utils/auth.server'
// import {fs, path} from '~/utils/files.server'

export const loader = defineLoader(async ({request}) => {
	// await requireUser(request)

	// const dirname = import.meta.dirname
	// const csvFilePath = path.resolve(
	// 	dirname,
	// 	'..',
	// 	'assets',
	// 	'files',
	// 	'contacts.csv',
	// )

	// const csvContent = await fs.readFile(csvFilePath, 'utf-8')
	// const fileStream = createReadableStreamFromReadable(Readable.from(csvContent))
	// return new Response(fileStream, {
	// 	headers: {
	// 		'Content-Type': 'text/csv',
	// 		'Content-Disposition': 'attachment; filename="contacts.csv"',
	// 		'Cache-Control': 'public, max-age=31536000, immutable',
	// 	},
	// })
	return json({})
})
