import {unstable_defineLoader as defineLoader, redirect} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {getReferrerRoute} from '~/utils/misc'
import {action} from './__task_form'

export {action}

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)
	const referrer = getReferrerRoute(request)
	return redirect(referrer)
})
