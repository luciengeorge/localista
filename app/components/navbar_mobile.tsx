import {Logout03Icon, Menu02Icon, type HugeiconsProps} from '@hugeicons/react'
import {Form, Link, NavLink, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {match} from 'ts-pattern'
import {z} from 'zod'
import {type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {CommandMenu} from './command_menu'
import {Logo} from './icons/logo'
import {Localista} from './localista'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from './ui/sheet'

const IconSchema = z.custom<
	React.FC<Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>>
>(
	value => {
		return typeof value === 'function' || value instanceof Function
	},
	{
		message: 'Must be a valid React functional component',
	},
)
export const NavLinksSchema = z.array(
	z
		.object({
			text: z.string(),
			Icon: IconSchema,
			type: z.literal('link'),
			to: z.string(),
		})
		.or(
			z.object({
				text: z.string(),
				Icon: IconSchema,
				type: z.literal('button'),
			}),
		),
)

const SIDE = 'left'

export function NavbarMobile({links}: {links: z.infer<typeof NavLinksSchema>}) {
	const {user} = useLoaderData<typeof rootLoader>()
	const [open, setOpen] = useState(false)
	const [sheetOpen, setSheetOpen] = useState(false)

	if (!user) {
		return null
	}

	return (
		<div className="md:hidden fixed top-0 left-0 bg-background z-50 w-full">
			<Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
				<SheetTrigger className="p-6">
					<Menu02Icon />
				</SheetTrigger>
				<SheetContent className="bg-white flex flex-col h-full" side={SIDE}>
					<Link
						to="/"
						className="flex items-center gap-3"
						onClick={() => setSheetOpen(false)}
					>
						<span className="sr-only">Home</span>
						<Logo className="size-8 shrink-0" />
						<Localista className="w-1/3 mr-8" />
					</Link>
					<SheetHeader className="items-start">
						<SheetTitle className="text-left">
							<div className="whitespace-nowrap overflow-hidden font-semibold flex items-center justify-center gap-3">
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
									id="logout-mobile"
								>
									<AuthenticityTokenInput />
									<HoneypotInputs />
									<button
										type="submit"
										className="group text-sm text-secondary-700 hover:text-primary-600 w-full flex items-center justify-center gap-3 group"
										form="logout-mobile"
									>
										<div className="flex items-center justify-center">
											<div className="rounded-full size-8 flex items-center justify-center">
												<Logout03Icon className="size-5 text-secondary-950 group-hover:text-primary" />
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
