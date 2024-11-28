import {type MetaFunction} from '@remix-run/node'
import {Outlet} from '@remix-run/react'

export const meta: MetaFunction = () => []

export const handle = {
	breadcrumb: 'contacts',
	to: '/contacts',
}

export async function loader() {
	return {}
}

export default function Contacts() {
	return <Outlet />
}
