import {sendError, setCustomData, setError} from '@appsignal/nodejs'

function getUid() {
	return `${new Date().getTime()}-${Math.random().toString(36).slice(2)}`
}

function processAppSignalError(error: unknown) {
	return error instanceof Error ? error : new Error(JSON.stringify(error))
}

export function setAppsignalError(
	error: unknown,
	info?: Record<string, unknown>,
) {
	const uid = getUid()

	setError(processAppSignalError(error))
	setCustomData({uid, ...info})

	return uid
}

export function sendAppsignalError(
	error: unknown,
	info?: Record<string, unknown>,
) {
	if (process.env.NODE_ENV !== 'production') return
	const uid = getUid()

	sendError(processAppSignalError(error), () => {
		setCustomData({uid, ...info})
	})

	return uid
}
