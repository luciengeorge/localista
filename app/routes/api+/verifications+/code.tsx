import {redirect, type LoaderFunctionArgs} from '@remix-run/node'
import {requireAnonymous} from '~/utils/auth.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireAnonymous(request)
	return redirect('/login')
}
