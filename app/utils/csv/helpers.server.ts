import {Channel} from '@prisma/client'
import {type Options, parse} from 'csv-parse'
import {type z} from 'zod'
import {type JsonSchema as MapColumnsSchema} from '../anthropic/requests/map-csv-columns.server'
import {castValue, isChannel} from '../misc/misc.server'
import {type CsvParserResult} from './schemas'

export async function parseCSV(
	content: string,
	mappedColumns: z.infer<typeof MapColumnsSchema> | null,
): Promise<CsvParserResult> {
	const lines = content.split('\n')
	if (lines.length === 0) {
		throw new Error('CSV is empty')
	}

	const headers = lines[0]?.split(',').map(h => h.trim())
	const skipColumnIndices =
		headers
			?.map((header, _) => header === '')
			.reduce<number[]>((acc, isEmpty, index) => {
				if (isEmpty) acc.push(index)
				return acc
			}, []) ?? []

	const filteredContent = lines
		.map(line => {
			const columns = line.split(',')
			return columns
				.filter((_, index) => !skipColumnIndices.includes(index))
				.join(',')
		})
		.join('\n')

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
			} else if (mappedColumns?.matches[context.column] === 'channel') {
				return isChannel(value) ? value : Channel.EMAIL
			}
			return castValue(value, mappedColumns?.matches[context.column] ?? null)
		},
		encoding: 'utf-8' as BufferEncoding,
	} as Options

	return new Promise((resolve, reject) => {
		parse(filteredContent, config, (err, records, info) => {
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
