import {
	CalendarLove01Icon,
	DashboardSquare01Icon,
	LockComputerIcon,
	Search02Icon,
	Settings01Icon,
	UserGroupIcon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {type User} from '@prisma/client'
import {NavbarDesktop} from './navbar_desktop'
import {NavbarMobile} from './navbar_mobile'

export function Navbar({user}: {user: Pick<User, 'admin'> | null}) {
	const links = [
		{
			text: 'Search',
			Icon: Search02Icon,
			type: 'button' as const,
		},
		{
			text: 'Events',
			to: '/events',
			Icon: CalendarLove01Icon,
			type: 'link' as const,
		},
		{
			text: 'Dashboard',
			to: '/dashboard',
			Icon: DashboardSquare01Icon,
			type: 'link' as const,
		},
		{
			text: 'Contacts',
			to: '/contacts',
			Icon: UserMultipleIcon,
			type: 'link' as const,
		},
		{
			text: 'Groups',
			to: '/groups',
			Icon: UserGroupIcon,
			type: 'link' as const,
		},
		{
			text: 'Settings',
			to: '/settings',
			Icon: Settings01Icon,
			type: 'link' as const,
		},
	]

	if (user?.admin) {
		links.push({
			text: 'Admin',
			to: '/admin',
			Icon: LockComputerIcon,
			type: 'link' as const,
		})
	}

	return (
		<>
			<NavbarMobile links={links} />
			<NavbarDesktop links={links} />
		</>
	)
}
