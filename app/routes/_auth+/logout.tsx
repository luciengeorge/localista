import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@remix-run/node'
import {logout} from '~/utils/auth.server.ts'
import {validateCSRF} from '~/utils/csrf.server.ts'
import {checkHoneypot} from '~/utils/honeypot.server.ts'

export const loader = defineLoader(async () => {
	return redirect('/login')
})

export const action = defineAction(async ({request}) => {
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	throw await logout({request})
})
