import {CustomFieldDataType, type CustomField} from '@prisma/client'
import parsecurrency from 'parsecurrency'
import {z} from 'zod'
import {type ContactsSchema} from '../contacts/schemas'
import {getCode} from '../misc/currencies'
import {
	CustomFieldBooleanSchema,
	CustomFieldDataSchema,
	CustomFieldDateTimeSchema,
	CustomFieldDefaultSchema,
	CustomFieldEmailSchema,
	CustomFieldMoneySchema,
	CustomFieldNumberSchema,
	CustomFieldPossibleValueSchema,
	CustomFieldSelectMultiChoiceSchema,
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
			channel: _channel,
			firstName: _firstName,
			lastName: _lastName,
			email: _email,
			phone: _phone,
			description: _description,
			instagramHandle: _instagramHandle,
			birthdate: _birthdate,
			photoUrl: _photoUrl,
			tags: _tags,
			company: _company,
			companyPosition: _companyPosition,
			linkedinProfileUrl: _linkedinProfileUrl,
			...customFields
		} = contact

		Object.entries(customFields)
			.filter(([_fieldName, field]) => typeof field !== 'string')
			.forEach(([fieldName, field]) => {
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

export function getCustomFieldFormDataSchema(datatype: CustomFieldDataType) {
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
		case CustomFieldDataType.MULTICHOICE:
			return z.object({
				datatype: z.literal(CustomFieldDataType.MULTICHOICE),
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
		case CustomFieldDataType.TEXTLARGE:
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

function processMoneyField(value: unknown) {
	const money = parsecurrency(String(value))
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
	value: unknown,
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
		case CustomFieldDataType.MULTICHOICE:
			return {
				value: String(value),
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
	return datatype === CustomFieldDataType.SELECT ||
		datatype === CustomFieldDataType.MULTICHOICE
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
		case CustomFieldDataType.MULTICHOICE:
			return {
				value: data.value,
				possibleValues: data.possibleValues,
			}
		case CustomFieldDataType.PHONE:
			return {
				value: data.value_full,
			}
		default:
			return {
				value: data.value,
			}
	}
}

export function getCustomFieldTypeDecoratorProps(type: CustomFieldDataType) {
	switch (type) {
		case CustomFieldDataType.BOOLEAN:
			return {label: 'Toggle', className: 'bg-teal-200 text-teal-800'}
		case CustomFieldDataType.DATETIME:
			return {label: 'Date', className: 'bg-orange-200 text-orange-800'}
		case CustomFieldDataType.EMAIL:
			return {label: 'Email', className: 'bg-blue-200 text-blue-800'}
		case CustomFieldDataType.MONEY:
			return {label: 'Money', className: 'bg-green-200 text-green-800'}
		case CustomFieldDataType.NUMBER:
			return {label: 'Numeric', className: 'bg-purple-200 text-purple-800'}
		case CustomFieldDataType.PHONE:
			return {label: 'Phone', className: 'bg-indigo-200 text-indigo-800'}
		case CustomFieldDataType.SELECT:
			return {label: 'Dropdown Select', className: 'bg-pink-200 text-pink-800'}
		case CustomFieldDataType.MULTICHOICE:
			return {
				label: 'Multiple Choice',
				className: 'bg-violet-200 text-violet-800',
			}
		case CustomFieldDataType.TEXT:
			return {label: 'Text', className: 'bg-gray-200 text-gray-800'}
		case CustomFieldDataType.TEXTLARGE:
			return {label: 'Text XL', className: 'bg-amber-200 text-amber-800'}
		case CustomFieldDataType.URL:
			return {label: 'URL', className: 'bg-cyan-200 text-cyan-800'}
		default:
			return {label: 'Unknown', className: 'bg-gray-300 text-gray-900'}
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
					...CustomFieldSelectMultiChoiceSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.MULTICHOICE:
				return {
					datatype: CustomFieldDataType.MULTICHOICE,
					...CustomFieldSelectMultiChoiceSchema.parse(customField.defaultData),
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
			case CustomFieldDataType.TEXTLARGE:
				return {
					datatype: CustomFieldDataType.TEXTLARGE,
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
