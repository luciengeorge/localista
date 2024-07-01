import {redirect, type LoaderFunctionArgs} from '@remix-run/node'
import {action} from '~/routes/groups+/__group_form'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'

export {action}

export async function loader({request}: LoaderFunctionArgs) {
	await requireClient(request)
	await requireUser(request)

	return redirect('/contacts')
}
