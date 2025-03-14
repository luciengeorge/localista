import {validateCSRF} from '../cookies/csrf.server'
import {checkHoneypot} from '../web-http/honeypot.server'

export async function validatePostRequest(request: Request) {
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	return formData
}
