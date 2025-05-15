import {
	type CustomFieldDataSchema,
	CustomFieldSelectMultiChoiceSchema,
} from '@/utils/custom-field/schema'
import {prisma} from '@/utils/data/db.server'
import {camelCase, capitalCase} from 'change-case'
import {type z} from 'zod'
import {CustomFieldDataType} from '~/prisma/client'
import {prepareCustomFieldData, processFieldValue} from './custom_field'

export const IPAG_FORMATION_SOUHAITEE_CUSTOM_FIELD_ID =
	'cm406wwmv004jvxx0qojhqte5'
export const IPAG_ORIGINE_TYPE_CUSTOM_FIELD_ID = 'cm406wwmt004dvxx0dko8zclr'
export const IPAG_DEPARTEMENT_CUSTOM_FIELD_ID = 'cm406wwn6004vvxx0c6yr8sly'
export const IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_ID = 'cm6b0zyx70003jq0i98xe31xv'

export interface UpsertCustomFieldArgs {
	customFields: z.infer<typeof CustomFieldDataSchema>[]
	clientId: string
	selectCustomFieldValues: Map<string, Set<string>>
	dbContactId: string
}

export async function upsertCustomField(args: UpsertCustomFieldArgs) {
	const {customFields, clientId, selectCustomFieldValues, dbContactId} = args

	const existingFields = await prisma.customField.findMany({
		where: {
			clientId,
			name: {
				in: customFields.map(cf => camelCase(cf.name)),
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

	const customFieldsData = customFields.map(customField => {
		const {name: customFieldName, datatype, value} = customField

		const name = camelCase(customFieldName)
		const label = capitalCase(customFieldName)
		const existingField = existingFieldsMap.get(name)

		const parsedDefaultData = CustomFieldSelectMultiChoiceSchema.safeParse(
			existingField?.defaultData,
		)
		const currentPossibleValues = parsedDefaultData.success
			? parsedDefaultData.data.possibleValues
			: []

		const mergedValues =
			datatype === CustomFieldDataType.SELECT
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
			properties: {datatype, value},
			mergedValues,
		}
	})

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

			const {properties, mergedValues} = customFieldsData[index] ?? {}
			const fieldValue = processFieldValue(
				properties?.value,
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
