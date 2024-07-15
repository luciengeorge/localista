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
import {PossibleValueSchema} from '~/routes/customFields+'
import {getSymbol} from '~/utils/currencies'
import {formatDateTime, isObjectEmpty, parseCustomFieldData} from '~/utils/misc'
import {MinusSignIcon} from './icons/minus_icon'
import {buttonVariants} from './ui/button'

export const CustomFieldDefaultSchema = z.object({
	value: z.string().optional(),
})

export const CustomFieldMoneySchema = z.object({
	value: z.number().optional(),
	currency: z.string().optional(),
})

export const CustomFieldSelectSchema = z.object({
	value: z.string().optional(),
	possibleValues: z.array(PossibleValueSchema),
})

export const CustomFieldDateTimeSchema = z.object({
	value: z.string().optional(),
})

export const CustomFieldNumberSchema = z.object({
	value: z.number().optional(),
})

export const CustomFieldEmailSchema = z.object({
	value: z.string().email().optional(),
})

export const CustomFieldUrlSchema = z.object({
	value: z.string().url().optional(),
})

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
	const contactCustomField = contactCustomFields?.find(
		field => field.customFieldId === customField.id,
	)

	const data = isObjectEmpty(contactCustomField?.data)
		? customField.defaultData
		: contactCustomField!.data
	const parsedContactData = parseCustomFieldData({
		datatype: customField.datatype,
		defaultData: data,
	})

	if (!parsedContactData?.value) {
		return <MinusSignIcon className="text-gray-400 mx-auto" />
	}

	return match(parsedContactData)
		.with({datatype: CustomFieldDataType.NUMBER}, ({value}) => {
			return value ? (
				<FormattedNumber value={value} />
			) : (
				<MinusSignIcon className="text-gray-400 mx-auto" />
			)
		})
		.with({datatype: CustomFieldDataType.TEXT}, ({value}) => {
			return value || <MinusSignIcon className="text-gray-400 mx-auto" />
		})
		.with({datatype: CustomFieldDataType.DATETIME}, ({value}) => {
			return value ? (
				formatDateTime(value)
			) : (
				<MinusSignIcon className="text-gray-400 mx-auto" />
			)
		})
		.with(
			{datatype: CustomFieldDataType.MONEY},
			({value, currency: dataCurrency}) => {
				return value && dataCurrency ? (
					currency(value, {
						symbol: getSymbol(dataCurrency),
					})?.format({useVedic: true})
				) : (
					<MinusSignIcon className="text-gray-400 mx-auto" />
				)
			},
		)
		.with({datatype: CustomFieldDataType.URL}, ({value}) => {
			return value ? (
				<Link
					to={value}
					target="_blank"
					className={buttonVariants({variant: 'link', shape: 'sharp'})}
				>
					{value}
				</Link>
			) : (
				<MinusSignIcon className="text-gray-400 mx-auto" />
			)
		})
		.with({datatype: CustomFieldDataType.PHONE}, ({value}) => {
			return typeof value === 'string' ? (
				parsePhoneNumber(value)?.formatInternational()
			) : (
				<MinusSignIcon className="text-gray-400 mx-auto" />
			)
		})
		.otherwise(({value}) => {
			return value || <MinusSignIcon className="text-gray-400 mx-auto" />
		})
}
