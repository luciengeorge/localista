import {MinusSignIcon} from '@hugeicons/react'
import {CustomFieldDataType} from '@prisma/client'
import {Link} from '@remix-run/react'
import currency from 'currency.js'
import {FormattedNumber} from 'react-intl'
import {parsePhoneNumber} from 'react-phone-number-input'
import {match} from 'ts-pattern'
import {z} from 'zod'
import {type EditableContact} from '~/routes/_contacts+/__contact_form'
import {PossibleValueSchema} from '~/routes/customFields+'
import {getSymbol} from '~/utils/currencies'
import {
	cn,
	formatDateTime,
	isObjectEmpty,
	parseCustomFieldData,
} from '~/utils/misc'
import {buttonVariants} from './ui/button'

export const CustomFieldDefaultSchema = z.object({
	value: z.string().optional(),
})

export const CustomFieldBooleanSchema = z.object({
	value: z.boolean().optional(),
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
	contactId,
	center,
}: {
	customField: EditableContact['client']['customFields'][number]
	contactId: string
	center?: boolean
}) {
	const contactCustomField = customField.contactCustomFields?.find(
		({contactId: id}) => id === contactId,
	)

	const data = isObjectEmpty(contactCustomField?.data)
		? customField.defaultData
		: contactCustomField!.data

	const parsedContactData = parseCustomFieldData({
		datatype: customField.datatype,
		defaultData: data,
	})

	if (!parsedContactData?.value) {
		return (
			<MinusSignIcon className={cn('text-gray-400', {'md:mx-auto': center})} />
		)
	}

	return match(parsedContactData)
		.with({datatype: CustomFieldDataType.NUMBER}, ({value}) => {
			return value ? (
				<FormattedNumber value={value} />
			) : (
				<MinusSignIcon
					className={cn('text-gray-400', {'md:mx-auto': center})}
				/>
			)
		})
		.with({datatype: CustomFieldDataType.TEXT}, ({value}) => {
			return (
				value || (
					<MinusSignIcon
						className={cn('text-gray-400', {'md:mx-auto': center})}
					/>
				)
			)
		})
		.with({datatype: CustomFieldDataType.DATETIME}, ({value}) => {
			return value ? (
				formatDateTime(value)
			) : (
				<MinusSignIcon
					className={cn('text-gray-400', {'md:mx-auto': center})}
				/>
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
					<MinusSignIcon
						className={cn('text-gray-400', {'md:mx-auto': center})}
					/>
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
				<MinusSignIcon
					className={cn('text-gray-400', {'md:mx-auto': center})}
				/>
			)
		})
		.with({datatype: CustomFieldDataType.PHONE}, ({value}) => {
			return typeof value === 'string' ? (
				parsePhoneNumber(value)?.formatInternational()
			) : (
				<MinusSignIcon
					className={cn('text-gray-400', {'md:mx-auto': center})}
				/>
			)
		})
		.otherwise(({value}) => {
			return (
				value || (
					<MinusSignIcon
						className={cn('text-gray-400', {'md:mx-auto': center})}
					/>
				)
			)
		})
}
