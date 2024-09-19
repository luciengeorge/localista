import {
	CalendarLove01Icon,
	Search02Icon,
	Settings01Icon,
	UserGroupIcon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {NavbarDesktop} from './navbar_desktop'
import {NavbarMobile} from './navbar_mobile'

export function Navbar() {
	const links = [
		{
			text: 'Search',
			Icon: Search02Icon,
			type: 'button',
		},
		{
			text: 'Settings',
			to: '/settings',
			Icon: Settings01Icon,
			type: 'link',
		},
		{
			text: 'Events',
			to: '/events',
			Icon: CalendarLove01Icon,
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
			Icon: UserGroupIcon,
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
