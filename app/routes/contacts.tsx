import {type MetaFunction} from '@remix-run/node'
import {Outlet} from '@remix-run/react'

export const handle = {
	breadcrumb: 'contacts',
}

export const meta: MetaFunction = () => []

export async function loader() {
	return {}
}

export default function Contacts() {
	return <Outlet />
}
