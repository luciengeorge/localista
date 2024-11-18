import {Outlet} from '@remix-run/react'

import {type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'

export const handle = {
	breadcrumb: 'Events',
	actions: () => [
		{
			label: 'Create event',
			to: '/events/new',
		},
	],
}

export const meta = () => []

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return {}
}

export default function Events() {
	return <Outlet />
}
