import {type HugeiconsProps, MoreVerticalCircle01Icon} from '@hugeicons/react'
import type React from 'react'
import {Link, useLocation, useMatches} from 'react-router'
import {Fragment} from 'react/jsx-runtime'
import {z} from 'zod'
import {useIsMobile} from '~/hooks/use-mobile'
import {cn} from '~/utils/misc/misc'
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from './ui/breadcrumb'
import {buttonVariants} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {Separator} from './ui/separator'
import {SidebarTrigger} from './ui/sidebar'

const BREADCRUMBS_ACTIVE = false

const ActionsArraySchema = z.array(
	z.object({
		to: z.string(),
		label: z.string(),
		icon: z
			.custom<
				React.FC<
					Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
				>
			>()
			.optional(),
		variant: z
			.enum([
				'primary',
				'success',
				'default',
				'destructive',
				'warning',
				'outline',
				'outline-muted',
				'secondary',
				'ghost',
				'link',
				'link-destructive',
			])
			.optional(),
	}),
)
const ActionsSchema = z
	.function()
	.args(z.any())
	.returns(ActionsArraySchema)
	.or(ActionsArraySchema)

const MatchesSchema = z.object({
	handle: z.object({
		breadcrumb: z
			.function()
			.args(z.any())
			.returns(z.string())
			.or(z.string())
			.optional(),
		to: z.string().optional(),
		actions: ActionsSchema.optional().default([]),
		menuLinks: z.array(
			z.object({
				label: z.string(),
				to: z.string(),
			}),
		),
	}),
	data: z.record(z.string(), z.any()).optional().nullable(),
})

export function Header() {
	const matches = useMatches()
	const {pathname} = useLocation()
	const isMobile = useIsMobile()

	const matchesData = matches
		.map(match => {
			const parsedMatch = MatchesSchema.safeParse(match)
			const matchData = parsedMatch.success ? parsedMatch.data : null
			if (matchData) {
				return {
					id: match.id,
					current: match.pathname === pathname,
					breadcrumb: matchData.handle.breadcrumb
						? {
								label: (typeof matchData.handle.breadcrumb === 'function'
									? matchData.handle.breadcrumb(matchData.data)
									: matchData.handle.breadcrumb) as string,
								to: matchData.handle.to ?? match.pathname,
							}
						: undefined,
					menuLinks: matchData.handle.menuLinks,
					actions:
						typeof matchData.handle.actions === 'function'
							? matchData.handle.actions(matchData.data)
							: matchData.handle.actions,
				}
			}
			return null
		})
		.filter(match => match !== null)

	let breadcrumbs = matchesData
		.filter(match => match.breadcrumb)
		.map(match => ({id: match.id, ...match.breadcrumb!}))
	if ((isMobile && breadcrumbs.length > 3) || breadcrumbs.length > 4)
		breadcrumbs = [
			breadcrumbs[0]!,
			{
				id: 'ellipsis',
				label: '...',
				to: breadcrumbs[breadcrumbs.length - 3]!.to,
			},
			...breadcrumbs.slice(-2),
		]
	const actions = matchesData.find(match => match.current)?.actions ?? []

	return (
		<header className="flex sticky top-0 bg-background h-16 shrink-0 items-center justify-between gap-2 border-b px-4 z-20">
			<div className="flex items-center gap-2">
				<SidebarTrigger id="sidebar-trigger" className="-ml-1" />
				{BREADCRUMBS_ACTIVE ? (
					<>
						<Separator orientation="vertical" className="mr-2 h-4" />
						<Breadcrumb>
							<BreadcrumbList>
								{breadcrumbs.map(({id, to, label}, index) => (
									<Fragment key={id}>
										{index > 0 ? <BreadcrumbSeparator /> : null}
										<BreadcrumbItem>
											{index === breadcrumbs.length - 1 ? (
												<BreadcrumbPage
													className="font-heading uppercase"
													label={label}
												/>
											) : (
												<BreadcrumbLink
													className="font-heading uppercase"
													to={to}
													label={label}
												/>
											)}
										</BreadcrumbItem>
									</Fragment>
								))}
							</BreadcrumbList>
						</Breadcrumb>
					</>
				) : null}
			</div>
			{actions.length > 0 ? (
				<>
					<div className="hidden md:flex items-center gap-2">
						{actions.map(action => (
							<Link
								key={action.to}
								to={action.to}
								className={cn(
									buttonVariants({variant: action.variant}),
									'group',
								)}
							>
								{action.icon ? (
									<action.icon
										className={cn('size-4', {
											'fill-white transition-colors duration-150':
												!action.variant ||
												action.variant === 'primary' ||
												action.variant === 'success' ||
												action.variant === 'warning' ||
												action.variant === 'destructive' ||
												action.variant === 'secondary',
											'fill-primary':
												action.variant === 'outline' ||
												action.variant === 'default',
											'fill-secondary group-hover:fill-foreground':
												action.variant === 'outline-muted',
											'fill-foreground': action.variant === 'ghost',
											'fill-secondary-700 group-hover:fill-primary':
												action.variant === 'link',
											'fill-destructive group-hover:fill-destructive/90':
												action.variant === 'link-destructive',
										})}
									/>
								) : null}
								{action.label}
							</Link>
						))}
					</div>
					<div className="md:hidden">
						<DropdownMenu>
							<DropdownMenuTrigger id="header-dropdown-menu-trigger">
								<MoreVerticalCircle01Icon />
								<DropdownMenuContent>
									{actions.map(action => (
										<DropdownMenuItem key={action.to} asChild>
											<Link to={action.to}>{action.label}</Link>
										</DropdownMenuItem>
									))}
								</DropdownMenuContent>
							</DropdownMenuTrigger>
						</DropdownMenu>
					</div>
				</>
			) : null}
		</header>
	)
}
