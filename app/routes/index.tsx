import {type LoaderFunctionArgs} from '@remix-run/node'
import {redirect} from '@remix-run/react'
import {action} from '~/root'
import {requireUser} from '~/utils/auth.server.ts'

export {action}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	throw redirect('/events')
}
