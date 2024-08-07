import {redirect, type LoaderFunctionArgs} from '@remix-run/node'
import {action} from '~/routes/tasks+/__task_form'
import {requireUser} from '~/utils/auth.server'
import {getReferrerRoute} from '~/utils/misc'

export {action}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	const referrer = getReferrerRoute(request)

	return redirect(referrer)
}
