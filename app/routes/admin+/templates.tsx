import { Outlet } from 'react-router';

export const handle = {
	breadcrumb: 'Templates',
}

export async function loader() {
	return {}
}

export default function Templates() {
	return <Outlet />
}
