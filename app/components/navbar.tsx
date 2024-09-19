import {Cog8ToothIcon} from '@heroicons/react/24/outline'
import {UserMultipleIcon} from '@hugeicons/react'
import {CalendarHeartIcon} from './icons/calendar_heart_icon'
import {GroupIcon} from './icons/group_icon'
import {SearchIcon} from './icons/search_icon'
import {NavbarDesktop} from './navbar_desktop'
import {NavbarMobile} from './navbar_mobile'

export function Navbar() {
	const links = [
		{
			text: 'Search',
			Icon: SearchIcon,
			type: 'button',
		},
		{
			text: 'Settings',
			to: '/settings',
			Icon: Cog8ToothIcon,
			type: 'link',
		},
		{
			text: 'Events',
			to: '/events',
			Icon: CalendarHeartIcon,
			type: 'link',
		},
		{
			text: 'CRM',
			to: '/contacts',
			Icon: UserMultipleIcon,
			type: 'link',
		},
		{
			text: 'Groups',
			to: '/groups',
			Icon: GroupIcon,
			type: 'link',
		},
	] as const

	return (
		<>
			<NavbarMobile links={links} />
			<NavbarDesktop links={links} />
		</>
	)
}
