import {Outlet} from '@remix-run/react'

export const handle = {
	breadcrumb: 'workshops',
}

export async function loader() {
	return {}
}

export default function WorkshopsBase() {
	return <Outlet />
}
