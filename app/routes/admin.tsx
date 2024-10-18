import {type LoaderFunctionArgs} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {requireAdmin} from '~/utils/auth.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireAdmin(request)

	return {}
}

export default function Admin() {
	return <Outlet />
}
