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
import {z} from 'zod'
import {MAX_FILE_SIZE} from '~/routes/events+/__event_form'
import {request as mapCsvColumns} from '~/utils/anthropic/requests/map-csv-columns.server'
import {requireUser} from '~/utils/auth/auth.server'
import {validateCSRF} from '~/utils/cookies/csrf.server'
import {parseCSV} from '~/utils/csv/helpers.server'
import {prisma} from '~/utils/data/db.server'
import {checkHoneypot} from '~/utils/web-http/honeypot.server'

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
			const fileContent = Buffer.from(
				await data.file.text(),
				'utf-8',
			).toString()

			try {
				const mappedColumns = await mapCsvColumns(
					fileContent.split('\n')[0],
					clientId,
				)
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
						mappedColumns?.columns.filter(Boolean) ??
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
