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
import {MinusSignIcon} from './icons/minus_icon'
import {buttonVariants} from './ui/button'

export const CustomFieldDataSchema = z
	.object({
		value: z.any().optional(),
	})
	.passthrough()

export function CustomField({
	customField,
	contactCustomFields,
}: {
	customField: Pick<
		CustomFieldType,
		'id' | 'name' | 'label' | 'datatype' | 'defaultData'
	>
	contactCustomFields?: Array<
		Pick<ContactCustomField, 'id' | 'data' | 'customFieldId'>
	>
}) {
	const contactCustomFieldData = contactCustomFields?.find(
		field => field.customFieldId === customField.id,
	)?.data
	const parsedCustomFieldData = CustomFieldDataSchema.parse(
		customField.defaultData,
	)

	if (!contactCustomFieldData && !parsedCustomFieldData?.value) {
		return <MinusSignIcon className="text-gray-400 mx-auto" />
	}

	const parsedData = contactCustomFieldData
		? CustomFieldDataSchema.parse(contactCustomFieldData)
		: {value: null}
	const value = parsedData.value || parsedCustomFieldData.value

	return match(customField.datatype)
		.with(CustomFieldDataType.NUMBER, () => {
			return <FormattedNumber value={parseInt(value, 10)} />
		})
		.with(CustomFieldDataType.TEXT, () => {
			return value
		})
		.with(CustomFieldDataType.DATETIME, () => {
			return formatDateTime(value)
		})
		.with(CustomFieldDataType.MONEY, () => {
			return currency(value, {
				symbol: getSymbol(
					(parsedData.currency || parsedCustomFieldData.currency) as string,
				),
			})?.format({useVedic: true})
		})
		.with(CustomFieldDataType.URL, () => {
			return (
				<Link
					to={value}
					target="_blank"
					className={buttonVariants({variant: 'link', shape: 'sharp'})}
				>
					{value}
				</Link>
			)
		})
		.with(CustomFieldDataType.PHONE, () => {
			return typeof value === 'string'
				? parsePhoneNumber(value)?.formatInternational()
				: value
		})
		.otherwise(() => {
			return value
		})
}
