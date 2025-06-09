import {cn} from '@/utils/misc/misc'
import {
	DashboardSquare01Icon,
	UserAccountIcon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {NavLink, Outlet, useLocation} from 'react-router'
import {type Route} from './+types/settings'

export const handle = {
	breadcrumb: 'Settings',
}

export const meta: Route.MetaFunction = () => []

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
					className="flex items-center justify-center gap-x-8 overflow-x-auto"
					aria-label="Tabs"
				>
					{tabs.map(tab => (
						<NavLink
							key={tab.name}
							to={tab.href}
							className={cn(
								'group z-10 inline-flex shrink-0 items-center border-b-2 px-1 py-4 text-sm font-medium',
								pathName === tab.href
									? 'border-primary text-primary'
									: 'border-transparent text-muted-foreground hover:text-primary',
							)}
						>
							<tab.icon
								className={cn('-ml-0.5 size-5 shrink-0 sm:mr-2')}
								aria-hidden="true"
							/>
							<span className="sr-only shrink-0 sm:not-sr-only">
								{tab.name}
							</span>
						</NavLink>
					))}
				</nav>
			</div>
			<div className="mx-auto -mt-px w-full max-w-screen-md rounded-xl border p-6">
				<Outlet />
			</div>
		</>
	)
}
