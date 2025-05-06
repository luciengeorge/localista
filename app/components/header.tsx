import {type HugeiconsProps, MoreVerticalCircle01Icon} from '@hugeicons/react'
import type React from 'react'
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useState,
} from 'react'
import {useLocation, useMatches} from 'react-router'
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
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {Link} from './ui/link'
import {ScrollArea} from './ui/scroll-area'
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
		menuLinks: z
			.function()
			.args(z.any())
			.returns(
				z.array(
					z.object({
						label: z.string(),
						to: z.string(),
						active: z
							.function()
							.args(z.string())
							.returns(z.boolean())
							.optional(),
					}),
				),
			)
			.optional(),
		left: z.function().args(z.any()).returns(z.custom<ReactNode>()).optional(),
		right: z.function().args(z.any()).returns(z.custom<ReactNode>()).optional(),
	}),
	data: z.record(z.string(), z.any()).optional().nullable(),
})

interface HeaderContextType {
	heightPx: number
}

const HeaderContext = createContext<HeaderContextType>({heightPx: 80})

export function HeaderProvider({children}: {children: ReactNode}) {
	const isMobile = useIsMobile()
	const [heightPx, setHeightPx] = useState(80)

	useEffect(() => {
		setHeightPx(isMobile ? 60 : 80)
	}, [isMobile])

	const contextValue = {heightPx}
	return (
		<HeaderContext.Provider value={contextValue}>
			{children}
		</HeaderContext.Provider>
	)
}

export function useHeaderContext() {
	const context = useContext(HeaderContext)
	if (!context) {
		throw new Error('useHeaderContext must be used within a HeaderProvider')
	}
	return context
}

export function Header() {
	const matches = useMatches()
	const {pathname} = useLocation()
	const isMobile = useIsMobile()
	const {heightPx} = useHeaderContext()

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
					menuLinks: matchData.handle.menuLinks
						? matchData.handle.menuLinks(matchData.data)
						: [],
					actions:
						typeof matchData.handle.actions === 'function'
							? matchData.handle.actions(matchData.data)
							: matchData.handle.actions,
					left: matchData.handle.left?.(matchData.data),
					right: matchData.handle.right?.(matchData.data),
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
	const actionsMatches = matchesData
		.filter(match => match.actions.length > 0)
		.map(match => match.actions)
	const actions = actionsMatches.at(-1) ?? []

	const menuLinksMatches = matchesData
		.filter(match => match.menuLinks.length > 0)
		.map(match => match.menuLinks)
	const menuLinks = menuLinksMatches.at(-1) ?? []

	const leftMatches = matchesData.map(match => match.left).filter(Boolean)
	const left = leftMatches.at(-1) ?? null

	const rightMatches = matchesData.map(match => match.right).filter(Boolean)
	const right = rightMatches.at(-1) ?? null

	return (
		<header
			className="flex sticky bg-background top-0 shrink-0 items-center justify-between gap-2 border-b px-4 z-20"
			style={{height: `${heightPx}px`}}
		>
			<div className="flex items-center gap-2">
				<SidebarTrigger id="sidebar-trigger" className="-ml-1" />
				<Separator orientation="vertical" className="mr-2 h-4" />
				{BREADCRUMBS_ACTIVE ? (
					<>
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
						<Separator orientation="vertical" className="mr-2 h-4" />
					</>
				) : null}
				{!isMobile ? left : null}
			</div>
			{menuLinks.length > 0 ? (
				<ScrollArea className="-mb-2 shrink" dir="ltr">
					<div className="flex items-center gap-x-1 md:gap-x-2 lg:gap-x-3">
						{menuLinks.map(link => (
							<Link
								key={link.to}
								to={link.to}
								prefetch="intent"
								className={cn(
									'text-sm md:!text-base whitespace-nowrap !px-2 lg:!px-4',
									{
										'!text-foreground underline':
											link.active?.(pathname) || pathname.includes(link.to),
									},
								)}
							>
								{link.label}
							</Link>
						))}
					</div>
				</ScrollArea>
			) : null}
			<div className="flex items-center gap-x-2">
				{!isMobile && right ? (
					<>
						{right}
						<Separator orientation="vertical" className="mr-2 h-4" />
					</>
				) : null}
				{actions.length > 0 ? (
					<DropdownMenu>
						<DropdownMenuTrigger id="header-dropdown-menu-trigger">
							<MoreVerticalCircle01Icon />
							<DropdownMenuContent>
								{actions.map(action => (
									<DropdownMenuItem key={action.to} asChild>
										<Link
											to={action.to}
											variant={action.variant ?? 'unset'}
											size="sm"
											className="!block"
										>
											{action.label}
										</Link>
									</DropdownMenuItem>
								))}
							</DropdownMenuContent>
						</DropdownMenuTrigger>
					</DropdownMenu>
				) : null}
			</div>
		</header>
	)
}
