import {parseCustomFieldData} from '@/utils/custom-field/custom_field'
import {formatDateTime} from '@/utils/date-time/date-time'
import {getSymbol} from '@/utils/misc/currencies'
import {cn} from '@/utils/misc/misc'
import {MinusSignIcon} from '@hugeicons/react'
import {
	type ContactCustomField,
	type CustomField,
	CustomFieldDataType,
} from '@prisma/client'
import currency from 'currency.js'
import {FormattedNumber} from 'react-intl'
import {parsePhoneNumber} from 'react-phone-number-input'
import {Link} from 'react-router'
import {match} from 'ts-pattern'
import {isObjectEmpty} from '../utils/misc/misc.server'
import {buttonVariants} from './ui/button'

export function CustomField({
	customField,
	contactCustomFields,
	contactId,
	center,
}: {
	customField: Pick<
		CustomField,
		'id' | 'name' | 'label' | 'datatype' | 'defaultData'
	>
	contactCustomFields: Pick<
		ContactCustomField,
		'id' | 'data' | 'contactId' | 'customFieldId'
	>[]
	contactId: string
	center?: boolean
}) {
	const contactCustomField = contactCustomFields?.find(
		({contactId: id, customFieldId}) =>
			id === contactId && customFieldId === customField.id,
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
							rel="noreferrer"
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
