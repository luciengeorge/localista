import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@remix-run/node'
import {logout} from '~/utils/auth.server.ts'
import {validatePostRequest} from '~/utils/forms.server'

export const loader = defineLoader(async () => {
	return redirect('/login')
})

export const action = defineAction(async ({request}) => {
	await validatePostRequest(request)

	throw await logout({request})
})
