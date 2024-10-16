import {SourceCodeIcon, UserMultipleIcon} from '@hugeicons/react'
import {NavLink, Outlet, useLocation} from '@remix-run/react'
import {cn} from '~/utils/misc'

import type {MetaFunction} from '@remix-run/node'

export const meta: MetaFunction = () => []

export default function Settings() {
	const location = useLocation()
	const pathName = location.pathname
	const tabs = [
		{
			name: 'Integrations',
			href: '/settings',
			icon: SourceCodeIcon,
		},
		{
			name: 'Users',
			href: '/settings/users',
			icon: UserMultipleIcon,
		},
	]

	return (
		<>
			<div className="block">
				<nav className="mb-8 flex gap-8 w-full" aria-label="Tabs">
					{tabs.map(tab => (
						<NavLink
							key={tab.name}
							to={tab.href}
							className={cn(
								'group inline-flex items-center border-b-2 py-4 px-1 text-sm font-medium shrink-0',
								{
									'border-primary-600 text-primary-600': pathName === tab.href,
								},
							)}
						>
							<tab.icon
								className={cn('-ml-0.5 mr-2 shrink-0 size-5')}
								aria-hidden="true"
							/>
							<span className="shrink-0">{tab.name}</span>
						</NavLink>
					))}
				</nav>
			</div>
			<Outlet />
		</>
	)
}
