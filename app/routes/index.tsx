import {redirect, type LoaderFunctionArgs} from 'react-router'
import {requireUser} from '~/utils/auth.server.ts'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return redirect('/events')
}
