import {
	type ContactCustomField,
	type CustomField as CustomFieldType,
} from '@prisma/client'
import {FormattedNumber} from 'react-intl'
import {MinusSignIcon} from './icons/minus_icon'

export function CustomField({
	customField,
	contactCustomFields,
}: {
	customField: Pick<CustomFieldType, 'id' | 'name' | 'label' | 'datatype'>
	contactCustomFields?: Array<
		Pick<ContactCustomField, 'id' | 'value' | 'customFieldId'>
	>
}) {
	const contactCustomFieldValue = contactCustomFields?.find(
		field => field.customFieldId === customField.id,
	)?.value

	if (!contactCustomFieldValue) {
		return <MinusSignIcon />
	}

	return customField.datatype === 'number' ? (
		<FormattedNumber value={parseInt(contactCustomFieldValue, 10)} />
	) : (
		contactCustomFieldValue
	)
}
