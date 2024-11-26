import {Outlet} from 'react-router'

export const handle = {
	breadcrumb: 'contacts',
}

export async function loader() {
	return {}
}

export default function Contacts() {
	return <Outlet />
}
