import {unstable_defineLoader as defineLoader, redirect} from '@remix-run/node'
import {action} from '~/routes/tasks+/__task_form'
import {requireUser} from '~/utils/auth.server'
import {getReferrerRoute} from '~/utils/misc'

export {action}

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	const referrer = getReferrerRoute(request)

	return redirect(referrer)
})
