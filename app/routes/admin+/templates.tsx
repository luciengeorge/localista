import {Outlet, redirect} from 'react-router'

export const handle = {
	breadcrumb: 'Templates',
}

export async function loader() {
	throw redirect('/')
}

export default function Templates() {
	return <Outlet />
}
