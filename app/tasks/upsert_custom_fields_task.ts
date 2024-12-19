import {CustomFieldDataType} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {camelCase, capitalCase} from 'change-case'
import parsecurrency from 'parsecurrency'
import {type z} from 'zod'
import {type CustomFieldSchema} from '~/routes/contacts+/import'
import {type PossibleValueSchema} from '~/routes/customFields+'
import {getCode} from '~/utils/currencies'
import {prisma} from '~/utils/db.server'

export interface RunProps {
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

export const upsertCustomFieldsTask = task({
	id: 'upsert-custom-fields',
	run: async (fields: RunProps[]) => {
		for (const field of fields) {
			const {customFields, clientId, selectCustomFieldValues, dbContactId} =
				field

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
	},
})
