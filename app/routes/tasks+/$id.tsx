import {requireUser} from '~/utils/auth.server'
import {action} from './__task_form'

import {redirect, type LoaderFunctionArgs} from '@remix-run/node'
import {getReferrerRoute} from '~/utils/misc'

export {action}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const referrer = getReferrerRoute(request)
	return redirect(referrer)
}
