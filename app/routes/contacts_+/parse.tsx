import {parseWithZod} from '@conform-to/zod'
import {
	unstable_createMemoryUploadHandler as createMemoryUploadHandler,
	json,
	unstable_parseMultipartFormData as parseMultipartFormData,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {CsvError, parse, type Info, type Options} from 'csv-parse'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {castValue} from '~/utils/misc'
import {MAX_FILE_SIZE} from '../events+/__event_form'

export const UPLOAD_FILE_INTENT = 'UPLOAD_FILE'

export type CsvParserResult = {
	records: Array<Record<string, any>>
	info: Info
}

export const UploadFileSchema = z.object({
	intent: z.literal(UPLOAD_FILE_INTENT),
	file: z.instanceof(File).refine(file => {
		return !file || file.size <= MAX_FILE_SIZE
	}, 'File size must be less than 5MB'),
})

async function parseCSV(content: string): Promise<CsvParserResult> {
	const config = {
		columns: true,
		skipEmptyLines: true,
		trim: true,
		cast: (value, context) => {
			if (context.header) {
				return value
			}

			if (
				typeof context.column === 'string' &&
				context.column.match(/phone/i)
			) {
				return value
			}

			return castValue(value)
		},
		encoding: 'utf-8' as BufferEncoding,
	} as Options
	return new Promise((resolve, reject) => {
		parse(content, config, (err, records, info) => {
			if (err) {
				reject(err)
				return
			}

			try {
				resolve({records, info})
			} catch (e) {
				reject(e)
			}
		})
	})
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return redirect('/contacts/import')
}

export async function action({request}: ActionFunctionArgs) {
	await requireClient(request)
	await requireUser(request)
	const uploadHandler = createMemoryUploadHandler({
		maxPartSize: MAX_FILE_SIZE,
	})
	const formData = await parseMultipartFormData(request, uploadHandler)
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = await parseWithZod(formData, {
		schema: UploadFileSchema.transform(async (data, ctx) => {
			const fileContent = await data.file.text()
			try {
				const result = await parseCSV(fileContent)
				return result
			} catch (error) {
				if (error instanceof CsvError) {
					ctx.addIssue({
						path: ['file'],
						code: z.ZodIssueCode.custom,
						message: error.message,
					})
					return z.NEVER
				} else if (error instanceof Error) {
					ctx.addIssue({
						path: ['file'],
						code: z.ZodIssueCode.custom,
						message: error.message,
					})
					return z.NEVER
				} else {
					ctx.addIssue({
						path: ['file'],
						code: z.ZodIssueCode.custom,
						message: 'An unknown error occurred',
					})
					return z.NEVER
				}
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	return json({status: 'success', result: submission.value} as const, {
		status: 200,
	})
}
