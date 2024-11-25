import {Outlet} from '@remix-run/react'

export const handle = {
	breadcrumb: () => 'workshops',
}

export default function WorkshopsBase() {
	return <Outlet />
}
