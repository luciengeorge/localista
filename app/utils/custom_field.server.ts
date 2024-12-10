import {CustomFieldDataType} from '@prisma/client'
import {z} from 'zod'
import {type ContactsSchema} from '~/routes/contacts+/import'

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
			const safeParse = FieldSchema.safeParse(field)
			if (!safeParse.success) {
				console.log(customFields)
				console.log(field)
			}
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
