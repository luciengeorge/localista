import {sendError, setError} from '@appsignal/nodejs'
import {type Span} from '@opentelemetry/api'

export function setAppsignalError(error: unknown, span?: Span) {
	// if (process.env.NODE_ENV !== 'production') return
	if (error instanceof Error) {
		setError(error, span)
	} else {
		setError(new Error(JSON.stringify(error)), span)
	}
}
export function sendAppsignalError(error: unknown, fn?: () => void) {
	if (process.env.NODE_ENV !== 'production') return

	if (error instanceof Error) {
		sendError(error, fn)
	} else {
		sendError(new Error(JSON.stringify(error)), fn)
	}
}
