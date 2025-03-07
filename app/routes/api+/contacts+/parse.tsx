import {parseWithZod} from '@conform-to/zod'
import {
	type ActionFunctionArgs,
	unstable_createMemoryUploadHandler as createMemoryUploadHandler,
	data,
	type LoaderFunctionArgs,
	unstable_parseMultipartFormData as parseMultipartFormData,
	redirect,
} from '@remix-run/node'
import {CsvError} from 'csv-parse'
import iconv from 'iconv-lite'
import {z} from 'zod'
import {MAX_FILE_SIZE} from '~/routes/events+/__event_form'
import {request as mapCsvColumns} from '~/utils/anthropic/requests/map-csv-columns.server'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/cookies/csrf.server'
import {parseCSV} from '~/utils/csv/helpers.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'

export const UPLOAD_FILE_INTENT = 'UPLOAD_FILE'

export const UploadFileSchema = z.object({
	intent: z.literal(UPLOAD_FILE_INTENT),
	file: z.instanceof(File).refine(file => {
		return !file || file.size <= MAX_FILE_SIZE
	}, 'File size must be less than 5MB'),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return redirect('/import')
}

export async function action({request}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const uploadHandler = createMemoryUploadHandler({
		maxPartSize: MAX_FILE_SIZE,
	})
	const formData = await parseMultipartFormData(request, uploadHandler)
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = await parseWithZod(formData, {
		schema: UploadFileSchema.transform(async (data, ctx) => {
			const buffer = Buffer.from(await data.file.arrayBuffer())
			let fileContent: string
			if (
				buffer.length >= 3 &&
				buffer[0] === 0xef &&
				buffer[1] === 0xbb &&
				buffer[2] === 0xbf
			) {
				// It has a UTF-8 BOM, so use UTF-8
				fileContent = iconv.decode(buffer, 'utf-8')
			} else {
				// No BOM, try Windows-1252 (common for Excel exports)
				fileContent = iconv.decode(buffer, 'windows-1252')

				// If it still has encoding issues, you could try another encoding
				if (fileContent.includes('�')) {
					fileContent = iconv.decode(buffer, 'ISO-8859-1')
				}
			}
			fileContent = fileContent.replace(/Ž/g, 'é').replace(/ƒ/g, 'É')
			try {
				const mappedColumns = await mapCsvColumns(
					fileContent.split('\n')[0],
					clientId,
				)
				console.log('fileContent', fileContent)
				const result = await parseCSV(fileContent, mappedColumns)
				const columns = result.info.columns
				const customFields = await prisma.customField.findMany({
					where: {
						clientId,
					},
					select: {
						id: true,
						name: true,
					},
				})

				return {
					records: result.records,
					columns:
						mappedColumns?.columns ??
						(columns instanceof Array
							? (columns
									.map(column => ('name' in column ? column.name : undefined))
									.filter(Boolean) as string[])
							: []),
					matches: mappedColumns?.matches || {},
					customFields,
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
