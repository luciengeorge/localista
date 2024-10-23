import {NavLink} from '@remix-run/react'
import {useState} from 'react'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {useNavbarExpanded} from '~/root'
import {cn} from '~/utils/misc'
import {CommandMenu} from './command_menu'
import {type NavLinksSchema} from './navbar_mobile'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

export function NavItem({
	item,
}: {
	item: z.infer<typeof NavLinksSchema>[number]
}) {
	const navbarExpanded = useNavbarExpanded()
	const [open, setOpen] = useState(false)
	const [showTooltip, setShowTooltip] = useState(false)

	return (
		<li className="w-full pr-3">
			{match(item)
				.with({type: 'link'}, item => (
					<NavLink
						to={item.to}
						prefetch="intent"
						className={({isActive}) =>
							cn('flex items-center gap-3 group px-8 relative rounded-md', {
								'text-primary bg-white shadow-sm': isActive && navbarExpanded,
								'before:content[""] before:w-[4px] before:h-full before:bg-primary before:absolute before:left-0 before:top-0':
									isActive,
							})
						}
					>
						{({isActive}) => (
							<>
								<div className="flex items-center justify-center">
									<TooltipProvider>
										<Tooltip open={showTooltip}>
											<TooltipTrigger
												onMouseEnter={() => setShowTooltip(!navbarExpanded)}
												onMouseLeave={() => setShowTooltip(false)}
												className="rounded-full"
												tabIndex={-1}
											>
												<div
													className={cn(
														'rounded-full size-8 flex items-center justify-center border border-transparent',
														{
															'bg-secondary-100': !navbarExpanded,
															'border-primary bg-white':
																isActive && !navbarExpanded,
														},
													)}
												>
													<item.Icon
														className={cn(
															'size-5 text-secondary-950 group-hover:text-primary',
															{
																'text-primary': isActive,
															},
														)}
														variant={isActive ? 'solid' : 'stroke'}
													/>
												</div>
											</TooltipTrigger>
											<TooltipContent>{item.text}</TooltipContent>
										</Tooltip>
									</TooltipProvider>
								</div>
								<span
									className={cn({
										'scale-0': !navbarExpanded,
									})}
								>
									{item.text}
								</span>
							</>
						)}
					</NavLink>
				))
				.with({type: 'button'}, btn => (
					<CommandMenu open={open} setOpen={setOpen}>
						<button
							type="button"
							className="flex items-center justify-center gap-3 group px-8"
							onClick={() => setOpen(prev => !prev)}
						>
							<div className="flex items-center justify-center">
								<TooltipProvider>
									<Tooltip open={showTooltip}>
										<TooltipTrigger
											onMouseEnter={() =>
												setShowTooltip(!navbarExpanded && true)
											}
											onMouseLeave={() => setShowTooltip(false)}
											asChild
										>
											<div
												className={cn(
													'rounded-full text-secondary-950 size-8 flex items-center justify-center',
													{
														'bg-secondary-100': !navbarExpanded,
													},
												)}
											>
												<btn.Icon
													className={cn(
														'size-5 text-secondary-950 group-hover:text-primary',
													)}
												/>
											</div>
										</TooltipTrigger>
										<TooltipContent>{btn.text}</TooltipContent>
									</Tooltip>
								</TooltipProvider>
							</div>
							<span
								className={cn('text-secondary-700 group-hover:!text-primary', {
									'opacity-0': !navbarExpanded,
								})}
							>
								{btn.text}
							</span>
						</button>
					</CommandMenu>
				))
				.exhaustive()}
		</li>
	)
}
