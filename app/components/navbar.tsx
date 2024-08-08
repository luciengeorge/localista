import {
	ArrowLeftStartOnRectangleIcon,
	ChevronDoubleRightIcon,
	Cog8ToothIcon,
} from '@heroicons/react/24/outline'
import {type User} from '@prisma/client'
import {Form, Link, NavLink} from '@remix-run/react'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {cn} from '~/utils/misc'
import {CalendarHeartIcon} from './icons/calendar_heart_icon'
import {ContactsIcon} from './icons/contacts_icon'
import {GroupIcon} from './icons/group_icon'
import {Logo} from './icons/logo'

export function Navbar({user}: {user: Pick<User, 'id'> | null}) {
	const [expanded, setExpanded] = useState(false)
	const links = [
		{
			text: 'Events',
			to: '/events',
			Icon: CalendarHeartIcon,
		},
		{
			text: 'CRM',
			to: '/contacts',
			Icon: ContactsIcon,
		},
		{
			text: 'Groups',
			to: '/groups',
			Icon: GroupIcon,
		},
	]
	if (!user) {
		return null
	}

	return (
		<nav
			className={cn(
				'py-4 px-0 border-r transform-gpu transition-all overflow-hidden flex flex-col justify-between h-screen shrink-0',
				{
					'w-24': !expanded,
					'w-72': expanded,
				},
			)}
		>
			<ul className="grow flex flex-col transform-gpu transition-all items-start justify-start gap-8">
				<li className="p-0 border-b w-full">
					<div className="w-[95px] flex items-center justify-center pb-4">
						<Link
							to="/"
							className="w-12 flex items-center justify-center"
							prefetch="intent"
						>
							<Logo />
						</Link>
					</div>
				</li>
				<li className="p-0">
					<button
						type="button"
						onClick={() => setExpanded(prev => !prev)}
						className="group"
					>
						<span className="sr-only">Expand navbar</span>
						<div className="w-[95px] flex items-center justify-center">
							<ChevronDoubleRightIcon
								className={cn(
									'size-6 text-secondary-300 group-hover:text-primary',
									{
										'scale-x-[-1] text-primary': expanded,
									},
								)}
							/>
						</div>
					</button>
				</li>
				{links.map(link => (
					<li className="p-0" key={link.to}>
						<NavLink
							to={link.to}
							prefetch="intent"
							className={({isActive}) =>
								cn('flex items-end justify-center gap-8 group', {
									'text-primary-600': isActive,
								})
							}
						>
							{({isActive}) => (
								<>
									<div className="w-[95px] flex items-center justify-center">
										<link.Icon
											className={cn(
												'size-6 text-secondary-300 group-hover:text-primary-600',
												{
													'text-primary-600': isActive,
												},
											)}
										/>
									</div>
									<span>{link.text}</span>
								</>
							)}
						</NavLink>
					</li>
				))}
			</ul>
			<ul className="flex flex-col transform-gpu transition-all items-start justify-start gap-8">
				<li className="p-0">
					<NavLink
						to="/settings"
						prefetch="intent"
						className={({isActive}) =>
							cn('flex items-end justify-center gap-8 group', {
								'!text-primary-600': isActive,
							})
						}
					>
						{({isActive}) => (
							<>
								<div className="w-[95px] flex items-center justify-center">
									<Cog8ToothIcon
										className={cn(
											'size-6 text-secondary-300 group-hover:text-primary-600',
											{
												'!text-primary-600': isActive,
											},
										)}
									/>
								</div>
								<span>Settings</span>
							</>
						)}
					</NavLink>
				</li>
				<li className="p-0">
					<Form
						method="POST"
						action="/logout"
						className="flex items-end justify-center gap-8 group"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<button
							type="submit"
							className="group text-sm font-semibold text-secondary-700 hover:text-primary-600 w-full flex items-end justify-center gap-8 group"
						>
							<div className="w-[95px] flex items-center justify-center">
								<ArrowLeftStartOnRectangleIcon className="size-6 text-secondary-300 group-hover:text-primary-600" />
							</div>
							Logout
						</button>
					</Form>
				</li>
			</ul>
		</nav>
	)
}
