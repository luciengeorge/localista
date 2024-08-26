import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {
	ArrowLeftStartOnRectangleIcon,
	ChevronDoubleRightIcon,
} from '@heroicons/react/24/outline'
import {Form, useFetcher, useLoaderData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {type action as rootAction, type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {NavItem} from './nav_item'
import {type NavbarProps} from './navbar_mobile'

const fetcherKey = 'navbarExpanded'

export const NavbarSchema = z.object({
	expanded: z.literal('true').or(z.literal('false')),
})

export function useNavbarExpanded() {
	const data = useLoaderData<typeof rootLoader>()
	const fetcher = useFetcher<typeof rootAction>({key: fetcherKey})
	const expanded = fetcher?.formData?.get('expanded')
	if (expanded === 'true' || expanded === 'false') return expanded === 'true'

	return data.navbarExpanded || false
}

export function NavbarDesktop({links}: NavbarProps) {
	const {user} = useLoaderData<typeof rootLoader>()
	const fetcher = useFetcher<typeof rootAction>({key: fetcherKey})
	const navbarExpanded = useNavbarExpanded()
	const [form, fields] = useForm({
		constraint: getZodConstraint(NavbarSchema),
		defaultValue: {
			expanded: `${!navbarExpanded}`,
		},
		lastResult: fetcher.data?.result ?? null,
	})

	if (!user) {
		return null
	}

	const [firstName, lastName] = user.name.split(' ')

	return (
		<nav
			className={cn(
				'py-4 px-0 border-r transform-gpu transition-all overflow-hidden hidden md:flex flex-col justify-between h-screen shrink-0',
				{
					'w-24': !navbarExpanded,
					'w-64': navbarExpanded,
				},
			)}
		>
			<ul className="grow flex flex-col transform-gpu transition-all items-start justify-start gap-4">
				{navbarExpanded ? (
					<li>
						<div className="whitespace-nowrap overflow-hidden ml-8 font-semibold flex items-center justify-center gap-3">
							<div className="size-8 rounded-full bg-secondary-100 text-xs flex items-center justify-center border">
								{firstName[0].toUpperCase()}
								{lastName ? lastName[0].toUpperCase() : null}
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
				{links.map(link => (
					<NavItem item={link} key={link.text} />
				))}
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
