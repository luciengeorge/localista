import {type LoaderFunctionArgs} from '@remix-run/node'
import {redirect} from '@remix-run/react'
import {requireUser} from '~/utils/auth/auth.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return redirect('/events')
}
