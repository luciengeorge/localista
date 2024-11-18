import {Outlet} from '@remix-run/react'

import {type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'

export const handle = {
	breadcrumb: 'contacts',
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return {}
}

export default function Contacts() {
	return <Outlet />
}
