import {sendError, setCustomData, setError} from '@appsignal/nodejs'

function uid() {
	return `${new Date().getTime()}-${Math.random().toString(36).slice(2)}`
}

function processAppSignalError(error: unknown) {
	return error instanceof Error ? error : new Error(JSON.stringify(error))
}

export function setAppsignalError(error: unknown, info?: Record<string, any>) {
	setError(processAppSignalError(error))
	setCustomData({uid: uid(), ...info})
}

export function sendAppsignalError(error: unknown, info?: Record<string, any>) {
	if (process.env.NODE_ENV !== 'production') return

	sendError(processAppSignalError(error), () => {
		setCustomData({uid: uid(), ...info})
	})
}
