import * as chrono from 'chrono-node'
import {isValid, parse} from 'date-fns'
import moment from 'moment-timezone'
import pluralize from 'pluralize'
import {toSentence} from '../misc/array'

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

export function formatSecondsToTimer(seconds: number): string {
	const minutes = Math.floor(seconds / 60)
	const remainingSeconds = seconds % 60

	return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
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

export function secondsToDhms(seconds: number) {
	seconds = Number(seconds)
	const d = Math.floor(seconds / (3600 * 24))
	const h = Math.floor((seconds % (3600 * 24)) / 3600)
	const m = Math.floor((seconds % 3600) / 60)
	const s = Math.floor(seconds % 60)

	const dDisplay = d > 0 ? d + pluralize(' day', d) : ''
	const hDisplay = h > 0 ? h + pluralize(' hour', h) : ''
	const mDisplay = m > 0 ? m + pluralize(' minute', m) : ''
	const sDisplay = s > 0 ? s + pluralize(' second', s) : ''
	return toSentence([dDisplay, hDisplay, mDisplay, sDisplay].filter(Boolean))
}

export function secondsToDhm(seconds: number, compact?: boolean) {
	seconds = Number(seconds)
	const d = Math.floor(seconds / (3600 * 24))
	const h = Math.floor((seconds % (3600 * 24)) / 3600)
	const m = Math.floor((seconds % 3600) / 60)
	const dDisplay = d > 0 ? d + (compact ? 'd' : pluralize(' day', d)) : ''
	const hDisplay = h > 0 ? h + (compact ? 'h' : pluralize(' hour', h)) : ''
	const mDisplay = m > 0 ? m + (compact ? 'm' : pluralize(' minute', m)) : ''
	const timeElapsed = [dDisplay, hDisplay, mDisplay].some(Boolean)
	return timeElapsed
		? compact
			? [dDisplay, hDisplay, mDisplay].join(' ')
			: toSentence([dDisplay, hDisplay, mDisplay].filter(Boolean))
		: compact
			? '< 1m'
			: '< 1 minute'
}

export function getAbbreviation(timezone: string) {
	return moment.tz(timezone).format('z')
}

export function formatDateString(dateString: string) {
	const date = new Date(dateString)
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

export function calculateMedianTimeSpent(timesSpent: number[]) {
	if (timesSpent.length === 0) return 0

	const mid = Math.floor(timesSpent.length / 2)
	return timesSpent.length % 2 !== 0
		? timesSpent[mid]
		: ((timesSpent[mid - 1] ?? 0) + (timesSpent[mid] ?? 0)) / 2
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
		timeDurationString = 'N/A'
	}
	return timeDurationString
}

export function castDate(value: string) {
	const isoDate = new Date(value)
	if (!isNaN(isoDate.getTime())) {
		return isoDate.toISOString()
	}

	for (const format of formats) {
		const parsedDate = parse(value, format, new Date())

		if (isValid(parsedDate)) {
			return parsedDate
		}
	}
	return undefined
}

export function parseDate(value: string) {
	return chrono.parseDate(value, {timezone: 'UTC'}) || castDate(value) || value
}
