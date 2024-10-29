import Appsignal from '@appsignal/javascript'

export const appsignal = new Appsignal({
	key: window.ENV?.APPSIGNAL_FRONTEND_KEY,
})

export function captureError(error: unknown) {
	if (error instanceof Error || error instanceof ErrorEvent) {
		appsignal.sendError(error)
	} else {
		appsignal.sendError(new Error(JSON.stringify(error)))
	}
}
