import {CustomFieldDataType} from '@prisma/client'
import {camelCase, capitalCase} from 'change-case'
import parsecurrency from 'parsecurrency'
import {z} from 'zod'
import {type ContactsSchema} from '~/routes/contacts+/import'
import {getCode} from '~/utils/currencies'
import {
	type CustomFieldSchema,
	type PossibleValueSchema,
} from '~/utils/customFields/schemas'
import {prisma} from '~/utils/db.server'

const FieldSchema = z.object({
	datatype: z.nativeEnum(CustomFieldDataType),
	value: z.any().optional().nullable(),
})

export function getSelectCustomFieldValues(
	contacts: z.infer<typeof ContactsSchema>,
) {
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

export interface UpsertCustomFieldArgs {
	customFields: z.infer<typeof CustomFieldSchema>
	clientId: string
	selectCustomFieldValues: Map<string, Set<string>>
	dbContactId: string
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

function processFieldValue(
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

function prepareCustomFieldData(
	datatype: CustomFieldDataType,
	possibleValues?: Array<{value: string}>,
) {
	return datatype === CustomFieldDataType.SELECT
		? {defaultData: {possibleValues}}
		: {}
}

export async function upsertCustomField(args: UpsertCustomFieldArgs) {
	const {customFields, clientId, selectCustomFieldValues, dbContactId} = args

	const existingFields = await prisma.customField.findMany({
		where: {
			clientId,
			name: {
				in: Object.keys(customFields).map(name => camelCase(name)),
			},
		},
		select: {
			name: true,
			defaultData: true,
		},
	})

	const existingFieldsMap = new Map(
		existingFields.map(field => [field.name, field]),
	)

	const customFieldsData = Object.entries(customFields).map(
		([customFieldName, properties]) => {
			const name = camelCase(customFieldName)
			const label = capitalCase(customFieldName)
			const existingField = existingFieldsMap.get(name)

			const currentPossibleValues = ((existingField?.defaultData as any)
				?.possibleValues || []) as z.infer<typeof PossibleValueSchema>[]

			const mergedValues =
				properties.datatype === CustomFieldDataType.SELECT
					? [
							...new Set([
								...currentPossibleValues.map(pv => pv.value),
								...(selectCustomFieldValues.get(customFieldName) ?? []),
							]),
						].map(value => ({value}))
					: undefined

			return {
				name,
				label,
				properties,
				mergedValues,
			}
		},
	)

	const customFieldResults = await Promise.all(
		customFieldsData.map(({name, label, properties, mergedValues}) =>
			prisma.customField.upsert({
				where: {
					clientId_name: {name, clientId},
				},
				create: {
					name,
					label,
					clientId,
					datatype: properties.datatype,
					...prepareCustomFieldData(properties.datatype, mergedValues),
				},
				update: {
					label,
					datatype: properties.datatype,
					...prepareCustomFieldData(properties.datatype, mergedValues),
				},
				select: {id: true, datatype: true},
			}),
		),
	)

	const contactCustomFieldsData = customFieldResults
		.map((customField, index) => {
			if (!customField) return null

			const {properties, mergedValues} = customFieldsData[index]
			const fieldValue = processFieldValue(
				properties.value,
				customField.datatype,
				mergedValues,
			)

			return {
				where: {
					customFieldId_contactId: {
						contactId: dbContactId,
						customFieldId: customField.id,
					},
				},
				create: {
					contactId: dbContactId,
					customFieldId: customField.id,
					data: fieldValue,
				},
				update: {
					data: fieldValue,
				},
			}
		})
		.filter((data): data is NonNullable<typeof data> => data !== null)

	if (contactCustomFieldsData.length > 0) {
		await Promise.all(
			contactCustomFieldsData.map(data =>
				prisma.contactCustomField.upsert(data),
			),
		)
	}
}
