import {Outlet} from '@remix-run/react'

export const handle = {
	breadcrumb: 'contacts',
}

export async function loader() {
	return {}
}

export default function Contacts() {
	return <Outlet />
}
