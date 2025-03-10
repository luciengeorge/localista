import Appsignal from '@appsignal/javascript'
import {remember} from '@epic-web/remember'

export const appsignal = remember('appsignal', () => {
	return new Appsignal({
		key: window.ENV?.APPSIGNAL_FRONTEND_KEY,
		revision: window.ENV?.FLY_IMAGE_REF?.split(':')[1],
	})
})

function normalizeStackTrace(error: any) {
	const stack = error.stack
	if (!stack) return error

	const normalizedStack = stack.replace(
		/https?:\/\/([a-zA-Z0-9-]+)\.localista\.ai/g,
		'https://app.localista.ai',
	)

	const normalizedError = new Error(error.message)
	normalizedError.stack = normalizedStack

	return normalizedError
}

export function captureError(error: unknown) {
	if (window.ENV?.MODE !== 'production') return

	if (error instanceof Error || error instanceof ErrorEvent) {
		appsignal.sendError(normalizeStackTrace(error))
	} else {
		appsignal.sendError(new Error(JSON.stringify(normalizeStackTrace(error))))
	}
}
