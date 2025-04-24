import {Outlet} from 'react-router'
import {EnvelopePlusIcon} from '~/components/icons/envelope_plus_icon'
import {type Route} from './+types/events'

export const handle = {
	breadcrumb: 'Events',
	actions: () => [
		{
			label: 'Create event',
			icon: EnvelopePlusIcon,
			to: '/events/new',
		},
	],
}

export const meta: Route.MetaFunction = () => []

export async function loader() {
	return {}
}

export default function Events() {
	return <Outlet />
}
