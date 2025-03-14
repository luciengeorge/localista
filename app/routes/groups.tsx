import {type LoaderFunctionArgs} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {requireUser} from '~/utils/auth/auth.server'

export const handle = {
	breadcrumb: 'Groups',
	actions: () => [
		{
			label: 'Create group',
			to: '/groups/new',
		},
	],
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return {}
}

export default function Groups() {
	return <Outlet />
}
