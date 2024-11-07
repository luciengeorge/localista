import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {
	ArrowLeftDoubleIcon,
	ArrowRightDoubleIcon,
	Logout03Icon,
} from '@hugeicons/react'
import {Link, useFetcher, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {type z} from 'zod'
import {useNavbarCollapsed, type loader as rootLoader} from '~/root'
import {
	navbarFetcherKey,
	NavbarSchema,
	type action as navAction,
} from '~/routes/api+/nav'
import {cn} from '~/utils/misc'
import {Form} from './forms'
import {Logo} from './icons/logo'
import {Localista} from './localista'
import {NavItem} from './nav_item'
import {type NavLinksSchema} from './navbar_mobile'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

export function NavbarDesktop({
	links,
}: {
	links: z.infer<typeof NavLinksSchema>
}) {
	const {user} = useLoaderData<typeof rootLoader>()
	const fetcher = useFetcher<typeof navAction>({key: navbarFetcherKey})
	const [showTooltip, setShowTooltip] = useState(false)
	const navbarCollapsed = useNavbarCollapsed()
	const [form, fields] = useForm({
		id: 'nav-form',
		constraint: getZodConstraint(NavbarSchema),
		defaultValue: {
			collapsed: `${!navbarCollapsed}`,
		},
		lastResult: fetcher.data?.result ?? null,
	})
	const collapsedInputProps = getInputProps(fields.collapsed, {type: 'hidden'})

	if (!user) {
		return null
	}

	const DoubleArrowIcon = navbarCollapsed
		? ArrowRightDoubleIcon
		: ArrowLeftDoubleIcon

	return (
		<>
			<div
				className={cn('hidden md:block transform-gpu transition-all', {
					'w-24': navbarCollapsed,
					'w-64 mr-4 sm:mr-6 lg:mr-8': !navbarCollapsed,
				})}
			/>
			<nav
				className={cn(
					'py-4 bg-accent px-0 border-r transform-gpu transition-all overflow-hidden hidden md:flex flex-col justify-between fullscreen shrink-0 fixed top-0 left-0 bottom-0 z-50',
					{
						'w-24': navbarCollapsed,
						'w-64': !navbarCollapsed,
					},
				)}
			>
				<ul className="grow flex flex-col transform-gpu transition-all items-start justify-start gap-4">
					<li className="max-w-full">
						<div className="ml-8">
							<Link to="/" className="flex items-center gap-3">
								<span className="sr-only">Home</span>
								<Logo className="size-8 shrink-0" />
								{navbarCollapsed ? null : <Localista className="grow mr-8" />}
							</Link>
						</div>
					</li>
					{navbarCollapsed ? (
						<li>
							<div className="ml-8 size-8 rounded-full bg-secondary-100 font-semibold flex items-center justify-center border">
								{user.firstName[0].toUpperCase()}
							</div>
						</li>
					) : (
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
					)}
					<li>
						<fetcher.Form
							{...getFormProps(form)}
							method="POST"
							action="/api/nav"
						>
							<AuthenticityTokenInput />
							<HoneypotInputs />
							<input {...collapsedInputProps} key={collapsedInputProps.key} />
							<div className="group">
								<div className="ml-8 flex items-center justify-center">
									<button
										className="flex items-center justify-center size-8"
										type="submit"
										form={form.id}
									>
										<span className="sr-only">Expand navbar</span>
										<DoubleArrowIcon className="size-6 text-secondary-950 group-hover:text-primary" />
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
							id="logout-desktop"
						>
							<TooltipProvider>
								<Tooltip open={showTooltip}>
									<TooltipTrigger
										onMouseEnter={() => setShowTooltip(navbarCollapsed)}
										onMouseLeave={() => setShowTooltip(false)}
										className="rounded-full"
										tabIndex={-1}
										asChild
									>
										<button
											type="submit"
											className="group text-sm text-secondary-700 hover:text-primary-600 w-full flex items-center gap-3 group rounded-full"
											form="logout-desktop"
										>
											<div className="flex items-center justify-center">
												<div
													className={cn(
														'rounded-full size-8 flex items-center justify-center',
														{
															'bg-secondary-100': navbarCollapsed,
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
														'scale-0': navbarCollapsed,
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
		</>
	)
}
