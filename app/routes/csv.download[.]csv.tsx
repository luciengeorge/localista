import {
	createReadableStreamFromReadable,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import fs from 'fs/promises'
import path from 'path'
import {Readable} from 'stream'
import {requireUser} from '~/utils/auth.server'

export async function loader({request}: LoaderFunctionArgs) {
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
	const fileStream = createReadableStreamFromReadable(Readable.from(csvContent))

	return new Response(fileStream, {
		headers: {
			'Content-Type': 'text/csv',
			'Content-Disposition': 'attachment; filename="contacts.csv"',
			'Cache-Control': 'public, max-age=31536000, immutable',
		},
	})
}
