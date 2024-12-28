import {CustomFieldDataType} from '@prisma/client'
import {type ZodTypeAny} from 'zod'
import {Field, SwitchField} from './forms'

interface GuestViewFieldProps {
	guestId: string
	constraint: ZodTypeAny
	name: string
	initialValue?: string
	customType?: CustomFieldDataType
}

export function GuestViewField({
	guestId,
	name,
	constraint,
	customType,
}: GuestViewFieldProps) {
	function getFieldType(
		name: string,
		customType?: CustomFieldDataType,
	): HTMLInputElement['type'] {
		if (customType) {
			switch (customType) {
				case CustomFieldDataType.BOOLEAN:
					return 'checkbox'
				case CustomFieldDataType.DATETIME:
					return 'datetime-local'
				case CustomFieldDataType.EMAIL:
					return 'email'
				case CustomFieldDataType.MONEY:
				case CustomFieldDataType.NUMBER:
					return 'number'
				case CustomFieldDataType.PHONE:
					return 'tel'
				case CustomFieldDataType.URL:
					return 'url'
				default:
					return 'text'
			}
		} else {
			switch (name) {
				case 'email':
					return 'email'
				case 'birthdate':
					return 'date'
				case 'phone':
					return 'tel'
				default:
					return 'text'
			}
		}
	}
	const fieldType = getFieldType(name, customType)

	return <>{fieldType === 'checkbox' ? <SwitchField /> : <Field />}</>
}
