import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {
	ArrowLeftDoubleIcon,
	ArrowRightDoubleIcon,
	Logout03Icon,
} from '@hugeicons/react'
import {Form, useFetcher, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {
	navbarFetcherKey,
	useNavbarExpanded,
	type action as rootAction,
	type loader as rootLoader,
} from '~/root'
import {cn} from '~/utils/misc'
import {NavItem} from './nav_item'
import {type NavLinksSchema} from './navbar_mobile'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

export const NavbarSchema = z.object({
	expanded: z.literal('true').or(z.literal('false')),
})

export function NavbarDesktop({
	links,
}: {
	links: z.infer<typeof NavLinksSchema>
}) {
	const {user} = useLoaderData<typeof rootLoader>()
	const fetcher = useFetcher<typeof rootAction>({key: navbarFetcherKey})
	const [showTooltip, setShowTooltip] = useState(false)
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

	const expandedFieldProps = getInputProps(fields.expanded, {
		type: 'hidden',
	})
	const DoubleArrowIcon = navbarExpanded
		? ArrowLeftDoubleIcon
		: ArrowRightDoubleIcon

	return (
		<nav
			className={cn(
				'py-4 px-0 border-r transform-gpu transition-all overflow-hidden hidden md:flex flex-col justify-between h-dvh shrink-0',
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
								{user.firstName[0].toUpperCase()}
								{user.lastName ? user.lastName[0].toUpperCase() : null}
							</div>
							<span>
								{user.firstName}
								{user.firstName[user.firstName.length - 1] === 's'
									? "'"
									: "'s"}{' '}
								workspace
							</span>
						</div>
					</li>
				) : (
					<li>
						<div className="ml-8 size-8 rounded-full bg-secondary-100 font-semibold flex items-center justify-center border">
							{user.firstName[0].toUpperCase()}
						</div>
					</li>
				)}
				<li>
					<fetcher.Form {...getFormProps(form)} method="POST" action="/">
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<input {...expandedFieldProps} key={expandedFieldProps.key} />
						<div className="group">
							<div className="ml-8 flex items-center justify-center">
								<button
									className="flex items-center justify-center size-8"
									type="submit"
								>
									<span className="sr-only">Expand navbar</span>
									<DoubleArrowIcon
										className={cn(
											'size-6 text-secondary-950 group-hover:text-primary',
											{
												'text-primary': navbarExpanded,
											},
										)}
									/>
								</button>
							</div>
						</div>
					</fetcher.Form>
				</li>
				{links.map(link => (
					<NavItem item={link} key={link.text} />
				))}
			</ul>
			<ul className="flex flex-col transform-gpu transition-all items-start justify-start">
				<li className="w-full">
					<Form
						method="POST"
						action="/logout"
						className="flex items-center gap-3 group px-8"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<TooltipProvider>
							<Tooltip open={showTooltip}>
								<TooltipTrigger
									onMouseEnter={() => setShowTooltip(!navbarExpanded)}
									onMouseLeave={() => setShowTooltip(false)}
									className="rounded-full"
									tabIndex={-1}
									asChild
								>
									<button
										type="submit"
										className="group text-sm text-secondary-700 hover:text-primary-600 w-full flex items-center gap-3 group"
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
												<Logout03Icon className="size-5 text-secondary-950 group-hover:text-primary" />
											</div>
										</div>
										<span
											className={cn(
												'text-secondary-700 group-hover:text-primary',
												{
													'opacity-0': !navbarExpanded,
												},
											)}
										>
											Logout
										</span>
									</button>
								</TooltipTrigger>
								<TooltipContent>Logout</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					</Form>
				</li>
			</ul>
		</nav>
	)
}
