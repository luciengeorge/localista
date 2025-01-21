import {
	Channel,
	CustomFieldDataType,
	type CustomField,
	type Prisma,
} from '@prisma/client'
import {useFormAction, useNavigation} from '@remix-run/react'
import diff from 'arr-diff'
import clsx, {type ClassValue} from 'clsx'
import {isValid, parse} from 'date-fns'
import {parseAcceptLanguage} from 'intl-parse-accept-language'
// import {type FieldType} from 'jsforce'
import * as chrono from 'chrono-node'
import moment from 'moment-timezone'
import pluralize from 'pluralize'
import {parsePhoneNumber} from 'react-phone-number-input'
import {twMerge} from 'tailwind-merge'
import {type z} from 'zod'
import {type LoaderReturnType} from '~/routes/events+/$id+/guests+/$guestId+'
import {
	CustomFieldBooleanSchema,
	CustomFieldDateTimeSchema,
	CustomFieldDefaultSchema,
	CustomFieldEmailSchema,
	CustomFieldMoneySchema,
	CustomFieldNumberSchema,
	CustomFieldSelectSchema,
	CustomFieldUrlSchema,
	type CustomFieldFormSchema,
} from './customFields/schemas'

export const QR_CODE_URL =
	'https://res.cloudinary.com/dkslekzyh/image/upload/v1736874152/Screenshot_2025-01-14_at_5.01.38_pm_dgealw.png'

export const formats = [
	'MM/dd/yyyy',
	'M/d/yyyy',
	'dd/MM/yyyy',
	'd/M/yyyy',
	'yyyy-MM-dd',
	'yyyy/MM/dd',
	'dd-MM-yyyy',
	'MM-dd-yyyy',
	'd MMM yyyy',
	'MMM d, yyyy',
	'MMMM d, yyyy',
	'd MMMM yyyy',
	'yyyyMMdd',
	'ddMMyyyy',
	'MMddyyyy',
	'dd.MM.yyyy',
	'yyyy.MM.dd',
	'dd MMM yyyy',
	'EEE, MMM d, yyyy',
	'MMM d, yyyy',
	'MMMM d, yyyy',
	'd MMMM yyyy',
	'MM/dd/yyyy HH:mm',
	'M/d/yyyy HH:mm',
	'MM/dd/yyyy hh:mm a',
	'M/d/yyyy hh:mm a',
	'MM/dd/yyyy HH:mm:ss',
	'M/d/yyyy HH:mm:ss',
	'MM/dd/yyyy hh:mm a',
	'M/d/yyyy hh:mm a',
]

export const currencies = Intl.supportedValuesOf('currency').map(currency => ({
	id: currency,
	name: currency,
	value: currency,
}))

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs))
}

export function getErrorMessage(error: unknown) {
	if (typeof error === 'string') return error
	if (
		error &&
		typeof error === 'object' &&
		'message' in error &&
		typeof error.message === 'string'
	) {
		return error.message
	}
	console.error('Unable to get error message for error', error)
	return 'Unknown Error'
}

export function mergeHeaders(
	...headers: Array<ResponseInit['headers'] | null | undefined>
) {
	const merged = new Headers()
	for (const header of headers) {
		if (!header) continue
		for (const [key, value] of new Headers(header).entries()) {
			merged.set(key, value)
		}
	}
	return merged
}

export function combineHeaders(
	...headers: Array<ResponseInit['headers'] | null>
) {
	const combined = new Headers()
	for (const header of headers) {
		if (!header) continue
		for (const [key, value] of new Headers(header).entries()) {
			combined.append(key, value)
		}
	}
	return combined
}

export function combineResponseInits(
	...responseInits: Array<ResponseInit | undefined>
) {
	let combined: ResponseInit = {}
	for (const responseInit of responseInits) {
		combined = {
			...responseInit,
			headers: combineHeaders(combined.headers, responseInit?.headers),
		}
	}
	return combined
}

export function getDomainUrl(request: Request) {
	const host =
		request.headers.get('X-Forwarded-Host') ?? request.headers.get('host')
	if (!host) {
		throw new Error('Could not determine domain URL.')
	}
	const protocol = host.includes('localhost') ? 'http' : 'https'
	return `${protocol}://${host}`
}

export function useIsSubmitting({
	formAction,
	formMethod = 'POST',
}: {
	formAction?: string
	formMethod?: 'POST' | 'GET' | 'PUT' | 'PATCH' | 'DELETE'
} = {}) {
	const contextualFormAction = useFormAction()
	const navigation = useNavigation()
	return (
		navigation.state === 'submitting' &&
		navigation.formAction === (formAction ?? contextualFormAction) &&
		navigation.formMethod === formMethod
	)
}

export function useIsPending({
	formAction,
	formMethod = 'POST',
	state = 'non-idle',
}: {
	formAction?: string
	formMethod?: 'POST' | 'GET' | 'PUT' | 'PATCH' | 'DELETE'
	state?: 'submitting' | 'loading' | 'non-idle'
} = {}) {
	const contextualFormAction = useFormAction()
	const navigation = useNavigation()
	const isPendingState =
		state === 'non-idle'
			? navigation.state !== 'idle'
			: navigation.state === state
	return (
		isPendingState &&
		navigation.formAction === (formAction ?? contextualFormAction) &&
		navigation.formMethod === formMethod
	)
}

export function getReferrerRoute(request: Request) {
	const referrer =
		request.headers.get('referer') ??
		request.headers.get('referrer') ??
		request.referrer
	const domain = getDomainUrl(request)
	if (referrer?.startsWith(domain)) {
		return referrer.slice(domain.length)
	} else {
		return '/'
	}
}

export function formatDate(date: string | Date, locale = 'en-US') {
	return new Date(date).toLocaleString(locale, {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	})
}

export function formatTime(date: string | Date, locale = 'en-US') {
	return new Date(date).toLocaleString(locale, {
		hour: 'numeric',
		minute: 'numeric',
	})
}

export function formatDateTime(
	date: string | Date,
	options?: {locale?: string; compact?: boolean},
) {
	const {locale = 'en-US', compact = false} = options ?? {}
	return new Date(date).toLocaleString(locale, {
		month: compact ? 'short' : 'long',
		day: '2-digit',
		year: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
	})
}

export function formatTimeDuration(duration: number): string {
	let timeDurationString = '< 1 min'
	if (duration >= 0) {
		const days = Math.floor(duration / (1000 * 60 * 60 * 24))
		const hours = Math.floor(
			(duration % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
		)
		const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60))
		if (days > 0) {
			timeDurationString = `${days} ${pluralize('day', days)}`
		} else if (hours > 0) {
			timeDurationString = `${hours} ${pluralize('hour', hours)}`
		} else if (minutes > 0) {
			timeDurationString = `${minutes} ${pluralize('min', minutes)}`
		}
	} else {
		timeDurationString = 'n/a'
	}
	return timeDurationString
}

export function isEmpty(array: Array<any>) {
	return array.length === 0
}

export function isNotEmpty(array: Array<any>) {
	return array.length > 0
}

export function castDate(value: string) {
	const isoDate = new Date(value)
	if (!isNaN(isoDate.getTime())) {
		return isoDate.toISOString()
	}

	for (let format of formats) {
		const parsedDate = parse(value, format, new Date())

		if (isValid(parsedDate)) {
			return parsedDate
		}
	}
	return undefined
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
		return (
			chrono.parseDate(value, {timezone: 'UTC'}) || castDate(value) || value
		)
	}

	return value
}

export function chunk<T>(arr: Array<T>, size: number = 50) {
	return Array.from({length: Math.ceil(arr.length / size)}, (_v, i) =>
		arr.slice(i * size, i * size + size),
	)
}

export function getLocaleFromRequest(req: Request) {
	const acceptLanguage = req.headers.get('accept-language')
	const locales = parseAcceptLanguage(acceptLanguage)
	const locale = locales[0] || 'en-US'

	return locale
}

export function getEnumValues(enumObj: Object) {
	return Object.values(enumObj)
}

export function mapCustomFieldData(
	data: z.infer<typeof CustomFieldFormSchema>['customField'],
) {
	switch (data.datatype) {
		case CustomFieldDataType.MONEY:
			return {
				value: data.value,
				currency: data.currency,
			}
		case CustomFieldDataType.SELECT:
			return {
				value: data.value,
				possibleValues: data.possibleValues,
			}
		case CustomFieldDataType.BOOLEAN:
			return {
				value:
					typeof data.value === 'boolean' ? data.value : data.value === 'true',
			}
		case CustomFieldDataType.DATETIME:
			return {
				value: data.value?.toString(),
			}
		case CustomFieldDataType.NUMBER:
			return {
				value: isNaN(Number(data.value)) ? 0 : Number(data.value),
			}
		case CustomFieldDataType.EMAIL:
		case CustomFieldDataType.URL:
		case CustomFieldDataType.TEXT:
		case CustomFieldDataType.PHONE:
			return {
				value: data.value?.toString(),
			}
	}
}

export function parseCustomFieldData(
	customField: Pick<CustomField, 'id' | 'datatype' | 'defaultData'>,
) {
	if (!customField.defaultData) {
		return {value: undefined, datatype: undefined}
	}
	try {
		switch (customField.datatype) {
			case CustomFieldDataType.BOOLEAN:
				return {
					datatype: CustomFieldDataType.BOOLEAN,
					...CustomFieldBooleanSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.MONEY:
				return {
					datatype: CustomFieldDataType.MONEY,
					...CustomFieldMoneySchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.SELECT:
				return {
					datatype: CustomFieldDataType.SELECT,
					...CustomFieldSelectSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.DATETIME:
				return {
					datatype: CustomFieldDataType.DATETIME,
					...CustomFieldDateTimeSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.NUMBER:
				return {
					datatype: CustomFieldDataType.NUMBER,
					...CustomFieldNumberSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.EMAIL:
				return {
					datatype: CustomFieldDataType.EMAIL,
					...CustomFieldEmailSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.URL:
				return {
					datatype: CustomFieldDataType.URL,
					...CustomFieldUrlSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.TEXT:
				return {
					datatype: CustomFieldDataType.TEXT,
					...CustomFieldDefaultSchema.parse(customField.defaultData),
				}
			case CustomFieldDataType.PHONE:
				return {
					datatype: CustomFieldDataType.PHONE,
					...CustomFieldDefaultSchema.parse(customField.defaultData),
				}
		}
	} catch (error) {
		console.error(
			'Error parsing custom field data with id',
			customField.id,
			error,
		)
		return {value: undefined, datatype: undefined}
	}
}

export function isObjectEmpty(
	obj?: Record<string, any> | Prisma.JsonValue,
): boolean {
	if (!obj) return true
	return Object.keys(obj).length === 0
}

export function formatDateString(dateString: string) {
	const date = new Date(dateString)
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

export function getAbbreviation(timezone: string) {
	return moment.tz(timezone).format('z')
}

export function getPages(totalPages: number, currentPage: number) {
	const pages = []

	pages.push({page: 1, id: 1})

	if (totalPages <= 6) {
		for (let i = 2; i <= totalPages; i++) {
			pages.push({page: i, id: i})
		}
	} else {
		pages.push({page: 2, id: 2}, {page: 3, id: 3})

		if (currentPage >= 4 && currentPage <= totalPages - 3) {
			if (currentPage !== 4) {
				pages.push({page: '...', id: 'ellipsis'})
			}
			pages.push({page: currentPage, id: currentPage})
			if (currentPage !== totalPages - 3) {
				pages.push({page: '...', id: 'ellipsis2'})
			}
			pages.push(
				{page: totalPages - 2, id: totalPages - 2},
				{
					page: totalPages - 1,
					id: totalPages - 1,
				},
				{
					page: totalPages,
					id: totalPages,
				},
			)
		} else if (currentPage >= totalPages - 3) {
			pages.push(
				{
					page: '...',
					id: 'ellipsis',
				},
				{page: totalPages - 2, id: totalPages - 2},
				{
					page: totalPages - 1,
					id: totalPages - 1,
				},
				{
					page: totalPages,
					id: totalPages,
				},
			)
		} else {
			pages.push(
				{
					page: '...',
					id: 'ellipsis',
					to: currentPage >= totalPages - 2 ? -10 : +10,
				},
				{page: totalPages - 2, id: totalPages - 2},
				{
					page: totalPages - 1,
					id: totalPages - 1,
				},
				{
					page: totalPages,
					id: totalPages,
				},
			)
		}
	}

	return pages
}

export function createPageLink(
	searchParams: URLSearchParams,
	options: Record<string, string>,
) {
	const params = new URLSearchParams(searchParams)
	Object.entries(options).forEach(([key, value]) => {
		params.set(key, value)
	})
	return `?${params.toString()}`
}

export function computeNewIds({
	checked,
	indeterminate,
	selectedIds,
	ids,
}: {
	checked: boolean
	indeterminate: boolean
	selectedIds: string[]
	ids: string[]
}) {
	const filteredIds = selectedIds.filter(id => ids.includes(id))
	if (checked || indeterminate) {
		return diff(filteredIds, ids)
	} else {
		return [...filteredIds, ...ids]
	}
}

export function getEventPublicUrl({
	eventId,
	clientSlug,
	externalUrl,
	token,
}: {
	eventId: string
	clientSlug: string
	externalUrl: string | null
	token?: string
}) {
	if (externalUrl) {
		return externalUrl
	}

	const domain =
		process.env.NODE_ENV === 'production'
			? `https://${clientSlug}.localista.ai/events/p/${eventId}`
			: `http://localhost:3001/events/p/${eventId}`

	const tokenParams = token ? new URLSearchParams({token}) : null
	return [domain, tokenParams?.toString()].filter(Boolean).join('?')
}

export function sanitizeFilename(filename: string): string {
	return filename
		.replace(/[^a-zA-Z0-9._-]/g, '_')
		.replace(/\s+/g, '_')
		.toLowerCase()
}

export function isChannel(value: string): value is Channel {
	return Object.values(Channel).includes(value as Channel)
}

export function isFieldHidden(
	guestListFieldInfos: LoaderReturnType['guestListFieldInfos'],
	fieldName: string,
) {
	return !!guestListFieldInfos.find(field => field.name === fieldName)?.hidden
}
