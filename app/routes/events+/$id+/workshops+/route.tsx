import { Outlet } from 'react-router';

export const handle = {
	breadcrumb: 'workshops',
}

export default function WorkshopsBase() {
	return <Outlet />
}
