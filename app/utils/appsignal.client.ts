import Appsignal from '@appsignal/javascript'
import {remember} from '@epic-web/remember'

export const appsignal = remember('appsignal', () => {
	return new Appsignal({
		key: window.ENV?.APPSIGNAL_FRONTEND_KEY,
	})
})

export function captureError(error: unknown) {
	if (window.ENV.MODE === 'development') return

	if (error instanceof Error || error instanceof ErrorEvent) {
		appsignal.sendError(error)
	} else {
		appsignal.sendError(new Error(JSON.stringify(error)))
	}
}
