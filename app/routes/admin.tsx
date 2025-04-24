import {Outlet} from 'react-router'
import {requireAdmin} from '~/utils/auth/auth.server'
import {type Route} from './+types/admin'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'Admin',
}

export async function loader({request}: Route.LoaderArgs) {
	const {user} = await requireAdmin(request)

	return {user}
}

export default function Admin() {
	return <Outlet />
}
