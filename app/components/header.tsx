import {type HugeiconsProps, MoreVerticalCircle01Icon} from '@hugeicons/react'
import {Link, useLocation, useMatches} from '@remix-run/react'
import React from 'react'
import {Fragment} from 'react/jsx-runtime'
import {z} from 'zod'
import {useIsMobile} from '~/hooks/use-mobile'
import {cn} from '~/utils/misc'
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

const BreadcrumbSchema = z.object({
	handle: z.object({
		breadcrumb: z
			.function()
			.args(z.any())
			.returns(z.string())
			.or(z.string())
			.optional(),
		to: z.string().optional(),
		actions: ActionsSchema.optional().default([]),
	}),
	data: z.record(z.string(), z.any()).optional().nullable(),
})

export function Header() {
	const matches = useMatches()
	const {pathname} = useLocation()
	const isMobile = useIsMobile()
	let breadcrumbs = matches
		.map(match => {
			const breadcrumbFunction = BreadcrumbSchema.safeParse(match)
			const breadcrumb = breadcrumbFunction.success
				? typeof breadcrumbFunction.data.handle.breadcrumb === 'function'
					? breadcrumbFunction.data.handle.breadcrumb(
							breadcrumbFunction.data.data,
						)
					: breadcrumbFunction.data.handle.breadcrumb
				: null
			const to = breadcrumbFunction.success
				? (breadcrumbFunction.data.handle.to ?? match.pathname)
				: match.pathname
			return breadcrumb
				? {
						id: match.id,
						to,
						children: breadcrumb,
					}
				: null
		})
		.filter(Boolean) as {id: string; to: string; children: React.ReactNode}[]
	const currentMatch = matches.find(match => match.pathname === pathname)
	const parsedHandle = BreadcrumbSchema.safeParse(currentMatch)
	const actions = parsedHandle.success
		? typeof parsedHandle.data.handle.actions === 'function'
			? parsedHandle.data.handle.actions(parsedHandle.data.data)
			: parsedHandle.data.handle.actions
		: []
	if ((isMobile && breadcrumbs.length > 3) || breadcrumbs.length > 4) {
		breadcrumbs = [
			breadcrumbs[0],
			{
				id: 'ellipsis',
				to: breadcrumbs[breadcrumbs.length - 3].to,
				children: '...',
			},
			breadcrumbs[breadcrumbs.length - 2],
			breadcrumbs[breadcrumbs.length - 1],
		]
	}

	return (
		<header className="flex sticky top-0 bg-background h-16 shrink-0 items-center justify-between gap-2 border-b px-4 z-20">
			<div className="flex items-center gap-2">
				<SidebarTrigger id="sidebar-trigger" className="-ml-1" />
				<Separator orientation="vertical" className="mr-2 h-4" />
				<Breadcrumb>
					<BreadcrumbList>
						{breadcrumbs.map(({id, to, children}, index) => (
							<Fragment key={id}>
								{index > 0 ? <BreadcrumbSeparator /> : null}
								<BreadcrumbItem>
									{index === breadcrumbs.length - 1 ? (
										<BreadcrumbPage className="font-heading uppercase">
											{children}
										</BreadcrumbPage>
									) : (
										<BreadcrumbLink asChild className="font-heading uppercase">
											<Link to={to} prefetch="intent">
												{children}
											</Link>
										</BreadcrumbLink>
									)}
								</BreadcrumbItem>
							</Fragment>
						))}
					</BreadcrumbList>
				</Breadcrumb>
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
