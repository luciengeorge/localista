import {Channel, CustomFieldDataType, type Prisma} from '@prisma/client'
import * as chrono from 'chrono-node'
import {parsePhoneNumber} from 'libphonenumber-js/min'

export const LOCALISTA = 'localista'
export const HEALTHCHECK_PATH = '/api/healthcheck'
export const QR_CODE_URL =
	'https://res.cloudinary.com/dkslekzyh/image/upload/v1736874152/Screenshot_2025-01-14_at_5.01.38_pm_dgealw.png'

export function isChannel(value: string): value is Channel {
	return Object.values(Channel).includes(value as Channel)
}

export function castValue(value: string, type: string | null) {
	if (
		type === CustomFieldDataType.TEXT ||
		type === CustomFieldDataType.EMAIL ||
		type === CustomFieldDataType.URL ||
		type === CustomFieldDataType.SELECT
	) {
		return value
	}

	if (
		value.match(/^null$/i) ||
		value.match(/^undefined$/i) ||
		value.match(/^nil$/i) ||
		value.match(/^\s*$/i) ||
		value === ''
	) {
		return ''
	}

	if (type === CustomFieldDataType.PHONE) {
		return parsePhoneNumber(value)?.formatInternational() ?? value
	}

	const lowerCaseValue = value.toLowerCase()
	if (
		lowerCaseValue === 'true' ||
		lowerCaseValue === 'false' ||
		type === CustomFieldDataType.BOOLEAN
	) {
		return lowerCaseValue === 'true'
	}

	if (
		type === CustomFieldDataType.NUMBER &&
		!isNaN(Number(value)) &&
		value.trim() !== '' &&
		!value.startsWith('+')
	) {
		return Number(value)
	}

	if (type === CustomFieldDataType.DATETIME) {
		return chrono.parseDate(value)
	}

	return value
}

export function isObjectEmpty(
	obj?: Record<string, unknown> | Prisma.JsonValue,
): boolean {
	if (!obj) return true
	return Object.keys(obj).length === 0
}
