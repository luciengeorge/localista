import {request as mapCsvColumns} from '@/utils/anthropic/requests/map-csv-columns.server'
import {requireUser} from '@/utils/auth/auth.server'
import {validateCSRF} from '@/utils/cookies/csrf.server'
import {parseCSV} from '@/utils/csv/helpers.server'
import {prisma} from '@/utils/data/db.server'
import {MAX_FILE_SIZE} from '@/utils/media/media'
import {createMemoryUploadHandler} from '@/utils/media/upload.server'
import {checkHoneypot} from '@/utils/web-http/honeypot.server'
import {parseWithZod} from '@conform-to/zod'
import {parseFormData} from '@mjackson/form-data-parser'
import {CsvError} from 'csv-parse'
import {data} from 'react-router'
import {z} from 'zod'
import {ContactSchema} from '~/app/utils/contacts/schemas'
import {convertRowKeys} from '../../import'
import type {Route} from './+types/parse-csv'

export type ParsedCSVRowInfo = {
	row: Record<string, unknown>
	errors?: string[]
	originalIndex?: number
}

export const UploadFileSchema = z.object({
	file: z.instanceof(File).refine(file => {
		return !file || file.size <= MAX_FILE_SIZE
	}, 'File size must be less than 5MB'),
})

export async function action({request}: Route.ActionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const formData = await parseFormData(
		request,
		createMemoryUploadHandler({
			maxPartSize: MAX_FILE_SIZE,
		}),
	)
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
					fileContent.split('\n')[0] ?? '',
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
						datatype: true,
					},
				})

				const contacts = convertRowKeys!(
					result.records,
					mappedColumns?.matches || {},
					[],
					customFields,
				)

				const validRows: ParsedCSVRowInfo[] = []
				const invalidRows: ParsedCSVRowInfo[] = []

				contacts.forEach((contact: any, index: number) => {
					const contactValidation = ContactSchema.safeParse(contact)
					if (contactValidation.success) {
						validRows.push({
							row: result.records[index] as Record<string, unknown>,
							originalIndex: index,
						})
					} else {
						const errors = contactValidation.error.errors.map(
							error => `${error.path.join('.')}: ${error.message}`,
						)
						invalidRows.push({
							row: result.records[index] as Record<string, unknown>,
							originalIndex: index,
							errors,
						})
					}
				})

				return {
					records: validRows,
					invalidRows,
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
