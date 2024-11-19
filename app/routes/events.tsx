import {Outlet} from '@remix-run/react'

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

export async function loader() {
	return {}
}

export default function Events() {
	return <Outlet />
}
