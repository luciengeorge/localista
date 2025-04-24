import {Outlet, redirect} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'
import {type Route} from './+types/groups'

export const handle = {
	breadcrumb: 'Groups',
	actions: () => [
		{
			label: 'Create group',
			to: '/groups/new',
		},
	],
}

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)
	return redirect('/events')
}

export default function Groups() {
	return <Outlet />
}
