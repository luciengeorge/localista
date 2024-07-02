import {
	CustomFieldDataType,
	type ContactCustomField,
	type CustomField as CustomFieldType,
} from '@prisma/client'
import {Link} from '@remix-run/react'
import currency from 'currency.js'
import {FormattedNumber} from 'react-intl'
import {parsePhoneNumber} from 'react-phone-number-input'
import {match} from 'ts-pattern'
import {z} from 'zod'
import {getSymbol} from '~/utils/currencies'
import {formatDateTime} from '~/utils/misc'
import {buttonVariants} from './button'
import {MinusSignIcon} from './icons/minus_icon'

const CustomFieldSchema = z
	.object({
		value: z.any(),
	})
	.passthrough()

export function CustomField({
	customField,
	contactCustomFields,
}: {
	customField: Pick<CustomFieldType, 'id' | 'name' | 'label' | 'datatype'>
	contactCustomFields?: Array<
		Pick<ContactCustomField, 'id' | 'data' | 'customFieldId'>
	>
}) {
	const contactCustomFieldData = contactCustomFields?.find(
		field => field.customFieldId === customField.id,
	)?.data
	const parsedData = CustomFieldSchema.parse(contactCustomFieldData)

	if (!contactCustomFieldData) {
		return <MinusSignIcon className="text-gray-400" />
	}

	return match(customField.datatype)
		.with(CustomFieldDataType.NUMBER, () => {
			return <FormattedNumber value={parseInt(parsedData.value, 10)} />
		})
		.with(CustomFieldDataType.TEXT, () => {
			return parsedData.value
		})
		.with(CustomFieldDataType.DATETIME, () => {
			return formatDateTime(parsedData.value)
		})
		.with(CustomFieldDataType.MONEY, () => {
			return currency(parsedData.value, {
				symbol: getSymbol(parsedData.currency as string),
			})?.format()
		})
		.with(CustomFieldDataType.URL, () => {
			return (
				<Link
					to={parsedData.value}
					target="_blank"
					className={buttonVariants({variant: 'link', shape: 'sharp'})}
				>
					{parsedData.value}
				</Link>
			)
		})
		.with(CustomFieldDataType.PHONE, () => {
			return typeof parsedData.value === 'string'
				? parsePhoneNumber(parsedData.value)?.formatInternational()
				: parsedData.value
		})
		.otherwise(() => {
			return parsedData.value
		})
}
