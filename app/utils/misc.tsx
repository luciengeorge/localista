import {
	CustomFieldDataType,
	type CustomField,
	type Prisma,
} from '@prisma/client'
import {useFormAction, useNavigation} from '@remix-run/react'
import diff from 'arr-diff'
import clsx, {type ClassValue} from 'clsx'
import {parseAcceptLanguage} from 'intl-parse-accept-language'
// import {type FieldType} from 'jsforce'
import moment from 'moment-timezone'
import {useEffect, useState} from 'react'
import {twMerge} from 'tailwind-merge'
import {type z} from 'zod'
import {
	CustomFieldDateTimeSchema,
	CustomFieldDefaultSchema,
	CustomFieldEmailSchema,
	CustomFieldMoneySchema,
	CustomFieldNumberSchema,
	CustomFieldSelectSchema,
	CustomFieldUrlSchema,
} from '~/components/custom_field'
import {type CustomFieldFormSchema} from '~/routes/customFields+'

const breakpoints = {
	sm: 640,
	md: 768,
	lg: 1024,
	xl: 1280,
}

interface BreakpointState {
	sm: boolean
	md: boolean
	lg: boolean
	xl: boolean
}

export function useBreakpoint(): BreakpointState {
	const [breakpoint, setBreakpoint] = useState<BreakpointState>({
		sm: false,
		md: false,
		lg: false,
		xl: false,
	})

	useEffect(() => {
		const handleResize = () => {
			const width = window.innerWidth
			setBreakpoint({
				sm: width >= breakpoints.sm,
				md: width >= breakpoints.md,
				lg: width >= breakpoints.lg,
				xl: width >= breakpoints.xl,
			})
		}

		handleResize()

		window.addEventListener('resize', handleResize)

		return () => window.removeEventListener('resize', handleResize)
	}, [])

	return breakpoint
}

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

export function formatDateTime(date: string | Date, locale = 'en-US') {
	return new Date(date).toLocaleString(locale, {
		month: 'long',
		day: '2-digit',
		year: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
	})
}

export function isEmpty(array: Array<any>) {
	return array.length === 0
}

export function isNotEmpty(array: Array<any>) {
	return array.length > 0
}

export function castValue(value: string) {
	const lowerCaseValue = value.toLowerCase()
	if (lowerCaseValue === 'true' || lowerCaseValue === 'false') {
		return lowerCaseValue === 'true'
	}

	if (
		value.match(/^null$/i) ||
		value.match(/^undefined$/i) ||
		value.match(/^nil$/i) ||
		value === ''
	) {
		return ''
	}

	if (!isNaN(Number(value)) && value.trim() !== '' && !value.startsWith('+')) {
		return Number(value)
	}

	const date = new Date(value)
	if (!isNaN(date.getTime())) {
		return date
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

// export function convertSalesforceFieldTypeToCustomFieldDataType(
// 	type: FieldType,
// ) {
// 	switch (type) {
// 		case 'string':
// 			return CustomFieldDataType.TEXT
// 		case 'boolean':
// 			return CustomFieldDataType.SELECT
// 		case 'int':
// 			return CustomFieldDataType.NUMBER
// 		case 'double':
// 			return CustomFieldDataType.NUMBER
// 		case 'date':
// 			return CustomFieldDataType.DATETIME
// 		case 'time':
// 			return CustomFieldDataType.DATETIME
// 		case 'datetime':
// 			return CustomFieldDataType.DATETIME
// 		case 'phone':
// 			return CustomFieldDataType.PHONE
// 		case 'url':
// 			return CustomFieldDataType.URL
// 		case 'email':
// 			return CustomFieldDataType.EMAIL
// 		default:
// 			return CustomFieldDataType.TEXT
// 	}
// }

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
		case CustomFieldDataType.DATETIME:
		case CustomFieldDataType.EMAIL:
		case CustomFieldDataType.URL:
		case CustomFieldDataType.NUMBER:
		case CustomFieldDataType.TEXT:
		case CustomFieldDataType.PHONE:
			return {
				value: data.value,
			}
	}
}

export function parseCustomFieldData(
	customField: Pick<CustomField, 'datatype' | 'defaultData'>,
) {
	if (!customField.defaultData) {
		return {value: undefined, datatype: undefined}
	}

	switch (customField.datatype) {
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
	selectedIds: Set<string>
	ids: Array<string>
}) {
	if (checked || indeterminate) {
		const newIds = diff([...selectedIds], ids)
		return new Set(newIds)
	} else {
		const newIds = [...selectedIds, ...ids]
		return new Set(newIds)
	}
}
