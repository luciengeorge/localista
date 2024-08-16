import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {
	ArrowLeftStartOnRectangleIcon,
	ChevronDoubleRightIcon,
	Cog8ToothIcon,
} from '@heroicons/react/24/outline'
import {Form, NavLink, useFetcher, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {match} from 'ts-pattern'
import {z} from 'zod'
import {type action as rootAction, type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {CommandMenu} from './command_menu'
import {CalendarHeartIcon} from './icons/calendar_heart_icon'
import {ContactsIcon} from './icons/contacts_icon'
import {GroupIcon} from './icons/group_icon'
import {SearchIcon} from './icons/search_icon'

const fetcherKey = 'navbarExpanded'

export const NavbarSchema = z.object({
	expanded: z.literal('true').or(z.literal('false')),
})

function useNavbarExpanded() {
	const data = useLoaderData<typeof rootLoader>()
	const fetcher = useFetcher<typeof rootAction>({key: fetcherKey})
	const expanded = fetcher?.formData?.get('expanded')
	if (expanded === 'true' || expanded === 'false') return expanded === 'true'

	return data.navbarExpanded || false
}

export function Navbar() {
	const {user} = useLoaderData<typeof rootLoader>()
	const fetcher = useFetcher<typeof rootAction>({key: fetcherKey})
	const navbarExpanded = useNavbarExpanded()
	const [open, setOpen] = useState(false)
	const [form, fields] = useForm({
		constraint: getZodConstraint(NavbarSchema),
		defaultValue: {
			expanded: `${!navbarExpanded}`,
		},
		lastResult: fetcher.data?.result ?? null,
	})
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
			Icon: ContactsIcon,
			type: 'link',
		},
		{
			text: 'Groups',
			to: '/groups',
			Icon: GroupIcon,
			type: 'link',
		},
	] as const

	if (!user) {
		return null
	}

	const [firstName, lastName] = user.name.split(' ')

	return (
		<nav
			className={cn(
				'py-4 px-0 border-r transform-gpu transition-all overflow-hidden flex flex-col justify-between h-screen shrink-0',
				{
					'w-24': !navbarExpanded,
					'w-64': navbarExpanded,
				},
			)}
		>
			<ul className="grow flex flex-col transform-gpu transition-all items-start justify-start gap-4">
				{navbarExpanded ? (
					<li>
						<div
							className={cn(
								{'scale-0': !navbarExpanded},
								'whitespace-nowrap overflow-hidden ml-8 font-semibold flex items-center justify-center gap-3',
							)}
						>
							<div className="size-8 rounded-full bg-secondary-100 text-xs flex items-center justify-center border">
								{firstName[0].toUpperCase()}
								{lastName[0].toUpperCase()}
							</div>
							<span>
								{firstName}
								{firstName[firstName.length - 1] === 's' ? "'" : "'s"} workspace
							</span>
						</div>
					</li>
				) : (
					<li>
						<div className="ml-8 size-8 rounded-full bg-secondary-100 font-semibold flex items-center justify-center border">
							{firstName[0].toUpperCase()}
						</div>
					</li>
				)}
				<li>
					<fetcher.Form {...getFormProps(form)} method="POST" action="/">
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<input
							{...getInputProps(fields.expanded, {
								type: 'hidden',
							})}
						/>
						<button type="submit" className="group">
							<span className="sr-only">Expand navbar</span>
							<div className="ml-8 flex items-center justify-center">
								<div className="flex items-center justify-center size-8">
									<ChevronDoubleRightIcon
										className={cn(
											'size-6 text-secondary-950 group-hover:text-primary',
											{
												'scale-x-[-1] text-primary': navbarExpanded,
											},
										)}
									/>
								</div>
							</div>
						</button>
					</fetcher.Form>
				</li>
				{links.map(link =>
					match(link)
						.with({type: 'link'}, link => (
							<li key={link.to}>
								<NavLink
									to={link.to}
									prefetch="intent"
									className={({isActive}) =>
										cn('flex items-center justify-center gap-3 group px-8', {
											'text-primary': isActive,
										})
									}
								>
									{({isActive}) => (
										<>
											<div className="flex items-center justify-center">
												<div
													className={cn(
														'rounded-full size-8 flex items-center justify-center',
														{
															'bg-secondary-100': !navbarExpanded,
														},
													)}
												>
													<link.Icon
														className={cn(
															'size-5 text-secondary-950 group-hover:text-primary',
															{
																'text-primary': isActive,
															},
														)}
													/>
												</div>
											</div>
											<span
												className={cn({
													'opacity-0': !navbarExpanded,
												})}
											>
												{link.text}
											</span>
										</>
									)}
								</NavLink>
							</li>
						))
						.with({type: 'button'}, btn => (
							<li key={btn.text}>
								<CommandMenu open={open} setOpen={setOpen}>
									<button
										type="button"
										className="flex items-center justify-center gap-3 group px-8"
										onClick={() => setOpen(prev => !prev)}
									>
										<div className="flex items-center justify-center">
											<div
												className={cn(
													'rounded-full text-secondary-950 size-8 flex items-center justify-center',
													{
														'bg-secondary-100': !navbarExpanded,
													},
												)}
											>
												<link.Icon
													className={cn(
														'size-5 text-secondary-950 group-hover:text-primary',
													)}
												/>
											</div>
										</div>
										<span
											className={cn(
												'text-secondary-700 group-hover:!text-primary',
												{
													'opacity-0': !navbarExpanded,
												},
											)}
										>
											{btn.text}
										</span>
									</button>
								</CommandMenu>
							</li>
						))
						.exhaustive(),
				)}
			</ul>
			<ul className="flex flex-col transform-gpu transition-all items-start justify-start">
				<li>
					<Form
						method="POST"
						action="/logout"
						className="flex items-center justify-center gap-3 group px-8"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<button
							type="submit"
							className="group text-sm text-secondary-700 hover:text-primary-600 w-full flex items-center justify-center gap-3 group"
						>
							<div className="flex items-center justify-center">
								<div
									className={cn(
										'rounded-full size-8 flex items-center justify-center',
										{
											'bg-secondary-100': !navbarExpanded,
										},
									)}
								>
									<ArrowLeftStartOnRectangleIcon className="size-5 text-secondary-950 group-hover:text-primary" />
								</div>
							</div>
							<span
								className={cn('text-secondary-700 group-hover:text-primary', {
									'opacity-0': !navbarExpanded,
								})}
							>
								Logout
							</span>
						</button>
					</Form>
				</li>
			</ul>
		</nav>
	)
}
