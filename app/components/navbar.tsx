import {
	CalendarLove01Icon,
	DashboardSquare01Icon,
	LockComputerIcon,
	Logout03Icon,
	Search02Icon,
	Settings01Icon,
	UserGroupIcon,
	UserIcon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {Link, NavLink, useLoaderData} from '@remix-run/react'
import {ChevronUp} from 'lucide-react'
import {useState} from 'react'
import {match} from 'ts-pattern'
import {type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {CommandMenu} from './command_menu'
import {Form} from './forms'
import {Logo} from './icons/logo'
import {Localista} from './localista'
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
	SidebarTrigger,
	useSidebar,
} from './ui/sidebar'

export function Navbar() {
	const {user, client} = useLoaderData<typeof rootLoader>()
	const [open, setOpen] = useState(false)
	const {isMobile, setOpenMobile} = useSidebar()

	const items = [
		{
			text: 'Search anything',
			secondaryText: '⌘K',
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
	]

	if (user?.admin) {
		items.push({
			text: 'Admin',
			to: '/admin',
			Icon: LockComputerIcon,
			type: 'link' as const,
		})
	}

	if (!user || !client) {
		return null
	}

	return (
		<>
			<Sidebar collapsible="icon" variant="floating">
				<SidebarHeader>
					<SidebarMenu>
						{isMobile ? null : (
							<SidebarMenuItem className="flex items-center gap-3 overflow-hidden">
								<SidebarMenuButton
									asChild
									className="justify-start w-fit"
									tooltip="Toggle sidebar ⌘B"
								>
									<SidebarTrigger />
								</SidebarMenuButton>
							</SidebarMenuItem>
						)}
						<SidebarMenuItem className="flex items-center gap-3 overflow-hidden">
							<SidebarMenuButton
								tooltip="Home"
								asChild
								size="lg"
								className="aspect-square w-12 shrink-0 flex items-center justify-center group/logo"
							>
								<NavLink
									to="/"
									className="size-full inline-block"
									onClick={() => isMobile && setOpenMobile(false)}
								>
									<Logo className="!size-full shrink-0" />
								</NavLink>
							</SidebarMenuButton>
							<div className="flex flex-col justify-center gap-0.5">
								<span className="font-semibold">
									<Localista className="w-2/3 h-5" />
								</span>
								<span className="h-5 font-heading uppercase">
									{client.name}
								</span>
							</div>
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
													onClick={() => setOpen(prev => !prev)}
													tooltip="Search anything ⌘K"
													className="bg-secondary-100 text-secondary-500"
												>
													<item.Icon />
													<div className="flex items-center justify-between grow">
														<span className="font-heading uppercase">
															{item.text}
														</span>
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
					<SidebarMenu>
						<SidebarMenuItem>
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<SidebarMenuButton className="gap-2" tooltip="Account">
										<UserIcon />
										<span className="text-ellipsis overflow-hidden text-nowrap font-heading uppercase">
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
									className="w-[--radix-popper-anchor-width]"
								>
									<DropdownMenuItem className="p-0">
										<SidebarMenuButton asChild>
											<Link to="/settings">
												<Settings01Icon className="size-4" />
												<span className="font-heading uppercase">
													Account settings
												</span>
											</Link>
										</SidebarMenuButton>
									</DropdownMenuItem>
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
