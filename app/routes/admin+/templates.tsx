import {Outlet} from '@remix-run/react'

export const handle = {
	breadcrumb: 'Templates',
}

export async function loader() {
	return {}
}

export default function Templates() {
	return <Outlet />
}
