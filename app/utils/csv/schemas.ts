import {type Info} from 'csv-parse'

export type CsvParserResult = {
	records: Array<Record<string, unknown>>
	info: Info
}
