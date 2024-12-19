import {type MetaFunction} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {EnvelopePlusIcon} from '~/components/icons/envelope_plus_icon'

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

export const meta: MetaFunction = () => []

export async function loader() {
	return {}
}

export default function Events() {
	return <Outlet />
}
