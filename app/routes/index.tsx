import {type LoaderFunctionArgs} from '@remix-run/node'
import {redirect} from '@remix-run/react'
import {requireUser} from '~/utils/auth.server.ts'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	throw redirect('/events')
}
