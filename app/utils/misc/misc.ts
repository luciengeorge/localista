import {type LoaderReturnType} from '@/routes/events+/$id+/guests+/$guestId+'
import {captureException} from '@sentry/react-router'
import diff from 'arr-diff'
import clsx, {type ClassValue} from 'clsx'
import {ParseError, parsePhoneNumber} from 'libphonenumber-js/min'
import {twMerge} from 'tailwind-merge'

export const LOCALISTA = 'localista'
export const HEALTHCHECK_PATH = '/api/healthcheck'
export const QR_CODE_URL =
	'https://res.cloudinary.com/dkslekzyh/image/upload/v1736874152/Screenshot_2025-01-14_at_5.01.38_pm_dgealw.png'

import {Channel, CustomFieldDataType, type Prisma} from '@prisma/client'
import * as chrono from 'chrono-node'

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

export function isTargetInSelection(
	target: HTMLElement,
	{
		selectionIds,
		selectionClassNames,
	}: {selectionIds?: string[]; selectionClassNames?: string[]},
) {
	if (
		(!selectionIds || selectionIds.length === 0) &&
		(!selectionClassNames || selectionClassNames.length === 0)
	)
		throw new Error('No ids or classNames provided')

	for (const id of selectionIds || []) {
		if (target.id === id || target.closest(`#${id}`)) return true
	}

	for (const className of selectionClassNames || []) {
		if (target.classList.contains(className) || target.closest(`.${className}`))
			return true
	}

	return false
}

export function normalizeString(value: string) {
	return value.replace(/\s/, '').toLowerCase()
}

export async function delayPromise<T>(
	promise: Promise<T>,
	ms: number,
): Promise<T> {
	await new Promise(resolve => setTimeout(resolve, ms))
	return await promise
}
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

export function isEmpty(array: Array<unknown>) {
	return array.length === 0
}

export function isNotEmpty(array: Array<unknown>) {
	return array.length > 0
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

export function isFieldHidden(
	guestListFieldInfos: LoaderReturnType['guestListFieldInfos'],
	fieldName: string,
) {
	return !!guestListFieldInfos.find(field => field.name === fieldName)?.hidden
}

export function getParsedPhoneNumber(phone?: string | null) {
	if (!phone) return null

	try {
		return parsePhoneNumber(phone)
	} catch (error) {
		if (error instanceof ParseError) {
			return null
		}

		captureException(error)
		throw error
	}
}
