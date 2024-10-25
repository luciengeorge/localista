import {sendError, setError} from '@appsignal/nodejs'

export function setAppsignalError(error: unknown) {
	if (error instanceof Error) {
		setError(error)
	} else {
		setError(new Error(JSON.stringify(error)))
	}
}

export function sendAppsignalError(error: unknown) {
	if (error instanceof Error) {
		sendError(error)
	} else {
		sendError(new Error(JSON.stringify(error)))
	}
}
