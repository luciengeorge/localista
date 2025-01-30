import {CustomFieldDataType, type CustomField} from '@prisma/client'
import parsecurrency from 'parsecurrency'
import {z, type ZodTypeAny} from 'zod'
import {type ContactsSchema} from '~/routes/import'
import {getCode} from '../currencies'
import {
	CustomFieldBooleanSchema,
	CustomFieldDataSchema,
	CustomFieldDateTimeSchema,
	CustomFieldDefaultSchema,
	CustomFieldEmailSchema,
	CustomFieldMoneySchema,
	CustomFieldNumberSchema,
	CustomFieldPossibleValueSchema,
	CustomFieldSelectSchema,
	CustomFieldUrlSchema,
	type CustomFieldFormDataSchema,
} from './schema'

type HTMLInputType =
	| 'number'
	| 'email'
	| 'date'
	| 'datetime-local'
	| 'url'
	| 'text'
	| 'tel'
	| 'search'
	| 'hidden'
	| 'checkbox'
	| 'color'
	| 'file'
	| 'month'
	| 'password'
	| 'radio'
	| 'range'
	| 'time'
	| 'week'

export function getCustomFieldInputType(
	datatype?: CustomFieldDataType,
): HTMLInputType {
	switch (datatype) {
		case CustomFieldDataType.NUMBER:
			return 'number'
		case CustomFieldDataType.DATETIME:
			return 'datetime-local'
		case CustomFieldDataType.EMAIL:
			return 'email'
		case CustomFieldDataType.URL:
			return 'url'
		default:
			return 'text'
	}
}

export function getSelectCustomFieldValues(
	contacts: z.infer<typeof ContactsSchema>,
) {
	const FieldSchema = CustomFieldDataSchema.omit({name: true})
	const selectFieldValues = new Map<string, Set<string>>()

	contacts.forEach(contact => {
		const {
			channel,
			firstName,
			lastName,
			email,
			phone,
			description,
			instagramHandle,
			birthdate,
			photoUrl,
			tags,
			...customFields
		} = contact

		Object.entries(customFields).forEach(([fieldName, field]) => {
			const parsedField = FieldSchema.parse(field)
			if (parsedField.datatype === 'SELECT') {
				if (!selectFieldValues.has(fieldName)) {
					selectFieldValues.set(fieldName, new Set())
				}
				if (parsedField.value) {
					selectFieldValues.get(fieldName)?.add(parsedField.value)
				}
			}
		})
	})

	return selectFieldValues
}

export function getCustomFieldFormDataSchema(
	datatype: CustomFieldDataType,
): ZodTypeAny {
	switch (datatype) {
		case CustomFieldDataType.MONEY:
			return z.object({
				datatype: z.literal(CustomFieldDataType.MONEY),
				value: z.number().optional(),
				currency: z.string().optional(),
			})
		case CustomFieldDataType.SELECT:
			return z.object({
				datatype: z.literal(CustomFieldDataType.SELECT),
				value: z.string().optional(),
				possibleValues: z.array(CustomFieldPossibleValueSchema),
			})
		case CustomFieldDataType.DATETIME:
			return z.object({
				datatype: z.literal(CustomFieldDataType.DATETIME),
				value: z.string().optional(),
			})
		case CustomFieldDataType.EMAIL:
			return z.object({
				datatype: z.literal(CustomFieldDataType.EMAIL),
				value: z.string().email().optional(),
			})
		case CustomFieldDataType.URL:
			return z.object({
				datatype: z.literal(CustomFieldDataType.URL),
				value: z.string().url().optional(),
			})
		case CustomFieldDataType.NUMBER:
			return z.object({
				datatype: z.literal(CustomFieldDataType.NUMBER),
				value: z.number().optional(),
			})
		case CustomFieldDataType.TEXT:
		case CustomFieldDataType.PHONE:
			return z.object({
				datatype: z
					.literal(CustomFieldDataType.TEXT)
					.or(z.literal(CustomFieldDataType.PHONE)),
				value: z.string().optional(),
			})
		case CustomFieldDataType.BOOLEAN:
			return z.object({
				datatype: z.literal(CustomFieldDataType.BOOLEAN),
				value: z.boolean().optional(),
			})
		default:
			throw new Error(`Unsupported datatype: ${datatype}`)
	}
}

function processMoneyField(value: any) {
	const money = parsecurrency(value?.toString())
	const currency =
		money && Boolean(money.symbol)
			? getCode(money.symbol)
			: money && Boolean(money.currency)
				? money.currency
				: 'USD'

	return {
		value: money?.value || 0,
		currency,
	}
}

export function processFieldValue(
	value: any,
	datatype: CustomFieldDataType,
	possibleValues?: Array<{value: string}>,
) {
	switch (datatype) {
		case CustomFieldDataType.MONEY:
			return processMoneyField(value)
		case CustomFieldDataType.NUMBER:
			return {
				value: isNaN(Number(value)) ? 0 : Number(value),
			}
		case CustomFieldDataType.SELECT:
			return {
				value,
				possibleValues,
			}
		default:
			return {value: String(value)}
	}
}

export function prepareCustomFieldData(
	datatype: CustomFieldDataType,
	possibleValues?: Array<{value: string}>,
) {
	return datatype === CustomFieldDataType.SELECT
		? {defaultData: {possibleValues}}
		: {}
}

export function mapCustomFieldData(
	data: z.infer<typeof CustomFieldFormDataSchema>,
) {
	switch (data.datatype) {
		case CustomFieldDataType.MONEY:
			return {
				value: data.value,
				currency: data.currency,
			}
		case CustomFieldDataType.SELECT:
			return {
				value: data.value,
				possibleValues: data.possibleValues,
			}
		case CustomFieldDataType.DATETIME:
		case CustomFieldDataType.EMAIL:
		case CustomFieldDataType.URL:
		case CustomFieldDataType.NUMBER:
		case CustomFieldDataType.TEXT:
		case CustomFieldDataType.BOOLEAN:
		case CustomFieldDataType.PHONE:
			return {
				value: data.value,
			}
	}
}

export function parseCustomFieldData(
	customField: Pick<CustomField, 'id' | 'datatype' | 'defaultData'>,
) {
	if (!customField.defaultData) {
		return {value: undefined, datatype: undefined}
	}

	try {
		switch (customField.datatype) {
			case CustomFieldDataType.BOOLEAN:
				return {
					datatype: CustomFieldDataType.BOOLEAN,
					...CustomFieldBooleanSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.MONEY:
				return {
					datatype: CustomFieldDataType.MONEY,
					...CustomFieldMoneySchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.SELECT:
				return {
					datatype: CustomFieldDataType.SELECT,
					...CustomFieldSelectSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.DATETIME:
				return {
					datatype: CustomFieldDataType.DATETIME,
					...CustomFieldDateTimeSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.NUMBER:
				return {
					datatype: CustomFieldDataType.NUMBER,
					...CustomFieldNumberSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.EMAIL:
				return {
					datatype: CustomFieldDataType.EMAIL,
					...CustomFieldEmailSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.URL:
				return {
					datatype: CustomFieldDataType.URL,
					...CustomFieldUrlSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.TEXT:
				return {
					datatype: CustomFieldDataType.TEXT,
					...CustomFieldDefaultSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.PHONE:
				return {
					datatype: CustomFieldDataType.PHONE,
					...CustomFieldDefaultSchema.parse(customField.defaultData),
				}
		}
	} catch (error) {
		console.error(error)
		return {value: undefined, datatype: undefined}
	}
}
