import {ArrowLeftStartOnRectangleIcon} from '@heroicons/react/24/outline'
import {type HugeiconsProps} from '@hugeicons/react'
import {Form, NavLink, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {match} from 'ts-pattern'
import {type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {CommandMenu} from './command_menu'
import {HamburgerMenuIcon} from './icons/hamburger_menu_icon'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from './ui/sheet'

interface ButtonLinkInterface {
	text: string
	Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
	type: 'button'
}

interface NavigationLinkInterface {
	text: string
	Icon:
		| React.ComponentType<React.SVGProps<SVGSVGElement>>
		| React.FC<Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>>
	type: 'link'
	to: string
}

export type NavItemProp = ButtonLinkInterface | NavigationLinkInterface

export interface NavbarProps {
	links: readonly NavItemProp[]
}

const side = 'left'

export function NavbarMobile({links}: NavbarProps) {
	const {user} = useLoaderData<typeof rootLoader>()
	const [open, setOpen] = useState(false)
	const [sheetOpen, setSheetOpen] = useState(false)

	if (!user) {
		return null
	}

	const [firstName, lastName] = user.name.split(' ')

	return (
		<div className="md:hidden">
			<Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
				<SheetTrigger className="p-6">
					<HamburgerMenuIcon />
				</SheetTrigger>
				<SheetContent className="bg-white flex flex-col h-full" side={side}>
					<SheetHeader className="items-start">
						<SheetTitle className="text-left">
							<div className="whitespace-nowrap overflow-hidden font-semibold flex items-center justify-center gap-3">
								<div className="size-8 rounded-full bg-secondary-100 text-xs flex items-center justify-center border">
									{firstName[0].toUpperCase()}
									{lastName ? lastName[0].toUpperCase() : null}
								</div>
								<span>
									{firstName}
									{firstName[firstName.length - 1] === 's' ? "'" : "'s"}{' '}
									workspace
								</span>
							</div>
						</SheetTitle>
					</SheetHeader>
					<nav className="grow flex flex-col justify-between">
						<ul className="grow flex flex-col transform-gpu transition-all items-start justify-start gap-4">
							{links.map(link =>
								match(link)
									.with({type: 'link'}, link => (
										<li key={link.to}>
											<NavLink
												to={link.to}
												prefetch="intent"
												onClick={() => setSheetOpen(false)}
												className={({isActive}) =>
													cn('flex items-center justify-center gap-3 group', {
														'text-primary': isActive,
													})
												}
											>
												{({isActive}) => (
													<>
														<div className="flex items-center justify-center">
															<div className="rounded-full size-8 flex items-center justify-center">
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
														<span>{link.text}</span>
													</>
												)}
											</NavLink>
										</li>
									))
									.with({type: 'button'}, btn => (
										<li key={btn.text}>
											<CommandMenu
												open={open}
												setOpen={setOpen}
												setSheetOpen={setSheetOpen}
											>
												<button
													type="button"
													className="flex items-center justify-center gap-3 group"
													onClick={() => setOpen(prev => !prev)}
												>
													<div className="flex items-center justify-center">
														<div className="rounded-full text-secondary-950 size-8 flex items-center justify-center">
															<link.Icon className="size-5 text-secondary-950 group-hover:text-primary" />
														</div>
													</div>
													<span className="text-secondary-700 group-hover:!text-primary">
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
									className="flex items-center justify-center gap-3 group"
								>
									<AuthenticityTokenInput />
									<HoneypotInputs />
									<button
										type="submit"
										className="group text-sm text-secondary-700 hover:text-primary-600 w-full flex items-center justify-center gap-3 group"
									>
										<div className="flex items-center justify-center">
											<div className="rounded-full size-8 flex items-center justify-center">
												<ArrowLeftStartOnRectangleIcon className="size-5 text-secondary-950 group-hover:text-primary" />
											</div>
										</div>
										<span className="text-secondary-700 group-hover:text-primary">
											Logout
										</span>
									</button>
								</Form>
							</li>
						</ul>
					</nav>
				</SheetContent>
			</Sheet>
		</div>
	)
}
