import {parseWithZod} from '@conform-to/zod'
import {Channel} from '@prisma/client'
import {
	type ActionFunctionArgs,
	unstable_createMemoryUploadHandler as createMemoryUploadHandler,
	data,
	type LoaderFunctionArgs,
	unstable_parseMultipartFormData as parseMultipartFormData,
	redirect,
} from '@remix-run/node'
import {CsvError, type Info, type Options, parse} from 'csv-parse'
import {z} from 'zod'
import {MAX_FILE_SIZE} from '~/routes/events+/__event_form'
import {
	parseCSV as aiParseCSV,
	type ParseCsvSchema,
} from '~/utils/anthropic.server'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/cookies/csrf.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {castValue, isChannel} from '~/utils/misc'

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

async function parseCSV(
	content: string,
	aiParse: z.infer<typeof ParseCsvSchema> | null,
): Promise<CsvParserResult> {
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
				context.column.match(/(phone|tel|mobile|cell|fax)/i)
			) {
				return value
			} else if (aiParse?.matches[context.column] === 'channel') {
				return isChannel(value) ? value : Channel.EMAIL
			}
			return castValue(value, aiParse?.matches[context.column] ?? null)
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
				const aiParse = await aiParseCSV(fileContent.split('\n')[0])
				console.log(aiParse)
				const result = await parseCSV(fileContent, aiParse)
				const columns = result.info.columns
				return {
					records: result.records,
					columns:
						aiParse?.columns ??
						(columns instanceof Array
							? (columns
									.map(column => ('name' in column ? column.name : undefined))
									.filter(Boolean) as string[])
							: []),
					matches: aiParse?.matches || {},
				}
			} catch (error) {
				ctx.addIssue({
					path: ['file'],
					code: z.ZodIssueCode.custom,
					message:
						error instanceof CsvError || error instanceof Error
							? error.message
							: 'An unknown error occured',
				})
				return z.NEVER
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	return data({status: 'success', result: submission.value} as const, {
		status: 200,
	})
}
