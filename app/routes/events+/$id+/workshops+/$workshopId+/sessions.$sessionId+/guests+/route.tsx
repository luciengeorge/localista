import {Outlet} from '@remix-run/react'

export async function loader() {
	return {}
}

export default function SessionGuests() {
	return <Outlet />
}
