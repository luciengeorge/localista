import {MinusSignIcon} from '@hugeicons/react'
import {CustomFieldDataType} from '@prisma/client'
import {Link} from '@remix-run/react'
import currency from 'currency.js'
import {FormattedNumber} from 'react-intl'
import {parsePhoneNumber} from 'react-phone-number-input'
import {match} from 'ts-pattern'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {getSymbol} from '~/utils/currencies'
import {parseCustomFieldData} from '~/utils/custom_field/custom_field'
import {cn, formatDateTime, isObjectEmpty} from '~/utils/misc'
import {buttonVariants} from './ui/button'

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
		: {
				...(customField.defaultData as Record<string, any>),
				...(contactCustomField?.data as Record<string, any>),
			}

	const parsedContactData = parseCustomFieldData({
		datatype: customField.datatype,
		defaultData: data,
		id: customField.id,
	})

	if (!parsedContactData?.value) {
		return (
			<MinusSignIcon className={cn('text-gray-400', {'md:mx-auto': center})} />
		)
	}

	return (
		<div className="break-words break-all">
			{match(parsedContactData)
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
				.with({datatype: CustomFieldDataType.SELECT}, ({value}) => {
					return (
						value ?? (
							<MinusSignIcon
								className={cn('text-gray-400', {'md:mx-auto': center})}
							/>
						)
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
				})}
		</div>
	)
}
