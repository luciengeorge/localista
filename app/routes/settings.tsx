import {
	DashboardSquare01Icon,
	UserAccountIcon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {NavLink, Outlet, useLocation} from '@remix-run/react'
import {cn} from '~/utils/misc/misc'

import type {MetaFunction} from '@remix-run/node'

export const handle = {
	breadcrumb: 'Settings',
}

export const meta: MetaFunction = () => []

export default function Settings() {
	const location = useLocation()
	const pathName = location.pathname
	const tabs = [
		{
			name: 'Account settings',
			href: '/settings',
			icon: UserAccountIcon,
		},
		{
			name: 'Integrations',
			href: '/settings/integrations',
			icon: DashboardSquare01Icon,
		},
		{
			name: 'Member access',
			href: '/settings/members',
			icon: UserMultipleIcon,
		},
	]

	return (
		<>
			<div>
				<nav
					className="flex gap-x-8 items-center justify-center overflow-x-auto"
					aria-label="Tabs"
				>
					{tabs.map(tab => (
						<NavLink
							key={tab.name}
							to={tab.href}
							className={cn(
								'group inline-flex items-center border-b-2 py-4 px-1 text-sm font-medium shrink-0 z-10',
								pathName === tab.href
									? 'border-primary text-primary'
									: 'border-transparent text-muted-foreground hover:text-primary',
							)}
						>
							<tab.icon
								className={cn('-ml-0.5 sm:mr-2 shrink-0 size-5')}
								aria-hidden="true"
							/>
							<span className="shrink-0 sr-only sm:not-sr-only">
								{tab.name}
							</span>
						</NavLink>
					))}
				</nav>
			</div>
			<div className="border p-6 rounded-xl -mt-px max-w-screen-md mx-auto w-full">
				<Outlet />
			</div>
		</>
	)
}
