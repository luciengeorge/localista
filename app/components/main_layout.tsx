import {Link, useLoaderData, useMatches} from '@remix-run/react'
import {Fragment} from 'react/jsx-runtime'
import {z} from 'zod'
import {useIsMobile} from '~/hooks/use-mobile'
import {type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {Navbar} from './navbar'
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from './ui/breadcrumb'
import {Separator} from './ui/separator'
import {SidebarInset, SidebarProvider, SidebarTrigger} from './ui/sidebar'

const BreadcrumFunction = z.object({
	handle: z.object({
		breadcrumb: z.function().args(z.object({slug: z.string()})),
	}),
	data: z.object({slug: z.string()}),
})
const BreadcrumbHandleMatch = BreadcrumFunction.or(
	z.object({
		handle: z.object({breadcrumb: z.any()}),
	}),
)

export function MainLayout({children}: {children: React.ReactNode}) {
	const {user, isPublicEventPage, isAuthRoute, navbarCollapsed} =
		useLoaderData<typeof rootLoader>()
	const isMobile = useIsMobile()
	const matches = useMatches()
	const breadcrumbs = matches
		.map(m => {
			const result = BreadcrumbHandleMatch.safeParse(m)
			if (!result.success || !result.data.handle.breadcrumb) return null

			const breadcrumbFunction = BreadcrumFunction.safeParse(result.data)
			const breadcrumb = breadcrumbFunction.success
				? breadcrumbFunction.data.handle.breadcrumb({
						slug: breadcrumbFunction.data.data.slug,
					})
				: result.data.handle.breadcrumb
			return {
				id: m.id,
				to: m.pathname,
				children: breadcrumb,
			}
		})
		.filter(Boolean) as {id: string; to: string; children: React.ReactNode}[]

	return (
		<SidebarProvider defaultOpen={navbarCollapsed}>
			<div className="flex w-dvw">
				{!isPublicEventPage ? (
					<>
						<Navbar />
					</>
				) : null}
				<div className="w-full relative">
					<SidebarInset className="w-full">
						<header className="flex sticky top-0 bg-background h-16 shrink-0 items-center gap-2 border-b px-4">
							{user && !isPublicEventPage ? (
								<SidebarTrigger className="-ml-1" />
							) : null}
							<Separator orientation="vertical" className="mr-2 h-4" />
							<Breadcrumb>
								<BreadcrumbList>
									{breadcrumbs.map(({id, to, children}, index) => (
										<Fragment key={id}>
											{index > 0 ? <BreadcrumbSeparator /> : null}
											<BreadcrumbItem>
												{index === breadcrumbs.length - 1 ? (
													<BreadcrumbPage>{children}</BreadcrumbPage>
												) : (
													<BreadcrumbLink asChild>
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
						</header>
						<main className="flex flex-col mx-auto max-w-screen-3xl w-full">
							<div
								className={cn(
									'p-4 sm:p-6 lg:p-8 flex flex-col grow',
									isMobile ? 'mt-12' : 'mt-0',
									{
										'items-center justify-center': isAuthRoute,
									},
								)}
							>
								{children}
							</div>
						</main>
					</SidebarInset>
				</div>
			</div>
		</SidebarProvider>
	)
}
