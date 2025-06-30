import {useCssSafeId} from '@/hooks/use-css-safe-id'
import {type loader as rootLoader} from '@/root'
import {cn} from '@/utils/misc/misc'
import {
	Analytics01Icon,
	CalendarLove01Icon,
	Logout03Icon,
	Search02Icon,
	Settings01Icon,
	StopIcon,
	UserAccountIcon,
	UserIcon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {ChevronDown, ChevronUp} from 'lucide-react'
import {Suspense, useState} from 'react'
import {Await, Link, NavLink, useLoaderData} from 'react-router'
import {match} from 'ts-pattern'
import {CommandMenu} from './command_menu'
import {Form} from './forms'
import {Logo} from './icons/logo'
import {Localista} from './localista'
import {buttonVariants} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from './ui/sidebar'

export function Navbar() {
	const {user, client, clients} = useLoaderData<typeof rootLoader>()
	const [open, setOpen] = useState(false)
	const {isMobile, setOpenMobile, state} = useSidebar()
	const formId = useCssSafeId()

	const items = [
		{
			text: 'Search anything',
			secondaryText: '⌘K',
			Icon: Search02Icon,
			type: 'button' as const,
			className: 'border bg-white hover:border-secondary-300 hover:bg-white',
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
			Icon: Analytics01Icon,
			type: 'link' as const,
		},
		{
			text: 'Contacts',
			to: '/contacts',
			Icon: UserMultipleIcon,
			type: 'link' as const,
		},
	]

	// if (user?.admin) {
	// 	items.push({
	// 		text: 'Admin',
	// 		to: '/admin',
	// 		Icon: LockComputerIcon,
	// 		type: 'link' as const,
	// 	})
	// }

	if (!user || !client || state === 'hidden') {
		return null
	}

	return (
		<>
			<Sidebar collapsible="icon" variant="floating">
				<SidebarHeader>
					<SidebarMenu>
						<SidebarMenuItem className="flex items-center gap-3 overflow-hidden">
							<SidebarMenuButton
								id="home"
								tooltip="Home"
								asChild
								size="lg"
								className="group/logo flex aspect-square w-12 shrink-0 items-center justify-center"
							>
								<NavLink
									to="/"
									className="inline-block size-full"
									onClick={() => isMobile && setOpenMobile(false)}
								>
									<Logo className="!size-full shrink-0" />
								</NavLink>
							</SidebarMenuButton>
							{user.admin ? (
								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<SidebarMenuButton
											id="account"
											className="mr-1 gap-2"
											tooltip="Account"
										>
											{client.id !== user.client.id ? (
												<span className="relative flex size-2">
													<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75"></span>
													<span className="relative inline-flex size-2 rounded-full bg-destructive"></span>
												</span>
											) : (
												<UserAccountIcon />
											)}
											<span className="overflow-hidden text-ellipsis text-nowrap font-heading uppercase">
												{client.name}
											</span>
											<ChevronDown className="ml-auto" />
										</SidebarMenuButton>
									</DropdownMenuTrigger>
									<DropdownMenuContent
										side="top"
										className="max-h-96 min-w-[--radix-popper-anchor-width] overflow-y-auto"
									>
										<Suspense fallback={<div>Loading...</div>}>
											<Await resolve={clients}>
												{clients =>
													clients.map(clt => (
														<DropdownMenuItem className="p-0" key={clt.id}>
															<SidebarMenuButton asChild>
																<Form
																	method="POST"
																	action="/api/clients"
																	id={`client-${clt.id}-form`}
																	className="!p-0"
																>
																	<input
																		type="hidden"
																		name="id"
																		value={clt.id}
																	/>
																	<SidebarMenuButton
																		type="submit"
																		id={`client-${clt.id}`}
																	>
																		<span className="font-heading uppercase">
																			{clt.name}
																		</span>
																	</SidebarMenuButton>
																</Form>
															</SidebarMenuButton>
														</DropdownMenuItem>
													))
												}
											</Await>
										</Suspense>
									</DropdownMenuContent>
								</DropdownMenu>
							) : (
								<div className="flex flex-col justify-center gap-0.5">
									<span className="font-semibold">
										<Localista className="h-5 w-2/3" />
									</span>
									<span className="h-5 font-heading uppercase">
										{client.name}
									</span>
								</div>
							)}
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarHeader>
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupLabel className="font-heading">
							Application
						</SidebarGroupLabel>
						<SidebarGroupContent>
							<SidebarMenu>
								{items.map(item => (
									<SidebarMenuItem key={item.text}>
										{match(item)
											.with({type: 'link'}, item => (
												<NavLink
													to={item.to}
													onClick={() => isMobile && setOpenMobile(false)}
												>
													{({isActive}) => (
														<SidebarMenuButton
															tooltip={item.text}
															id={item.text}
															isActive={isActive}
														>
															<item.Icon
																className={cn({'text-primary': isActive})}
															/>
															<span
																className={cn('font-heading uppercase', {
																	'text-primary': isActive,
																})}
															>
																{item.text}
															</span>
														</SidebarMenuButton>
													)}
												</NavLink>
											))
											.with({type: 'button'}, item => (
												<SidebarMenuButton
													id={item.text}
													onClick={() => setOpen(prev => !prev)}
													tooltip="Search anything ⌘K"
													className={cn(
														'bg-secondary-100 uppercase text-secondary-500',
														item.className,
													)}
												>
													<item.Icon />
													<div className="flex grow items-center justify-between">
														<span className="font-heading">{item.text}</span>
														<span className="text-heading">
															{item.secondaryText}
														</span>
													</div>
												</SidebarMenuButton>
											))
											.exhaustive()}
									</SidebarMenuItem>
								))}
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
				<SidebarFooter>
					{client.id !== user.client.id && user.admin ? (
						<>
							<Form
								method="POST"
								action="/api/clients"
								id={formId}
								className="hidden"
							>
								<input type="hidden" name="id" value={user.client.id} />
							</Form>
							<SidebarMenu>
								<SidebarMenuItem>
									<SidebarMenuButton
										tooltip="Stop impersonating"
										className={cn(
											buttonVariants({variant: 'destructive'}),
											'flex items-center justify-center gap-3',
											{
												'gap-0': state === 'collapsed',
											},
										)}
										form={formId}
										type="submit"
									>
										<StopIcon variant="solid" />
										<span className="font-heading uppercase">
											Stop Impersonating
										</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							</SidebarMenu>
						</>
					) : null}
					<SidebarMenu>
						<SidebarMenuItem>
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<SidebarMenuButton
										id="user"
										className="gap-2"
										tooltip="Account"
									>
										<UserIcon />
										<span className="overflow-hidden text-ellipsis text-nowrap font-heading uppercase">
											{user.firstName}
											{user.firstName[user.firstName.length - 1] === 's'
												? "'"
												: "'s"}{' '}
											workspace
										</span>
										<ChevronUp className="ml-auto" />
									</SidebarMenuButton>
								</DropdownMenuTrigger>
								<DropdownMenuContent
									side="top"
									className="min-w-[--radix-popper-anchor-width]"
								>
									<DropdownMenuItem className="p-0">
										<SidebarMenuButton asChild id="settings">
											<Link to="/settings">
												<Settings01Icon className="size-4" />
												<span className="font-heading uppercase">
													Account settings
												</span>
											</Link>
										</SidebarMenuButton>
									</DropdownMenuItem>
									{/* <DropdownMenuItem className="p-0">
										<SidebarMenuButton asChild id="settings">
											<Link to="/billing">
												<Invoice01Icon className="size-4" />
												<span className="font-heading uppercase">Billing</span>
											</Link>
										</SidebarMenuButton>
									</DropdownMenuItem> */}
									<DropdownMenuItem asChild>
										<Form
											method="POST"
											action="/logout"
											id="logout-desktop"
											className="!p-0"
										>
											<SidebarMenuButton type="submit" form="logout-desktop">
												<Logout03Icon className="size-4" />
												<span className="font-heading uppercase">Logout</span>
											</SidebarMenuButton>
										</Form>
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarFooter>
			</Sidebar>
			<CommandMenu open={open} setOpen={setOpen} />
		</>
	)
}
