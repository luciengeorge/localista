import {CustomFieldDataType} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {type ZodTypeAny} from 'zod'
import {ErrorList, Field, SwitchField} from './forms'

interface MiniGuestFormFieldProps {
	guestId: string
	constraint: ZodTypeAny
	name: string
	initialValue?: string
	customType?: CustomFieldDataType
}

export function MiniGuestFormField({
	guestId,
	name,
	constraint,
	initialValue,
	customType,
}: MiniGuestFormFieldProps) {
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

	const [value, setValue] = useState(initialValue ?? '')
	const [errors, setErrors] = useState<string[]>([])

	const fieldType = getFieldType(name, customType)

	return (
		<>
			{fieldType === 'checkbox' ? (
				<SwitchField
					value={value as 'on' | 'off'}
					onValueChange={setValue}
					inputProps={{name}}
					labelProps={{children: capitalCase(name)}}
				/>
			) : (
				<Field
					inputProps={{
						name,
						value,
						onChange: e => {
							setValue(e.target.value)
						},
					}}
					labelProps={{children: capitalCase(name)}}
				/>
			)}
			<ErrorList errors={errors} />
		</>
	)
}
