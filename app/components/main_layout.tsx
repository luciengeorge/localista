import {useLoaderData} from '@remix-run/react'
import {useIsMobile} from '~/hooks/use-mobile'
import {type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {Navbar} from './navbar'
import {SidebarProvider, SidebarTrigger} from './ui/sidebar'

export function MainLayout({children}: {children: React.ReactNode}) {
	const {user, isPublicEventPage, isAuthRoute, navbarCollapsed} =
		useLoaderData<typeof rootLoader>()
	const isMobile = useIsMobile()

	return (
		<SidebarProvider defaultOpen={navbarCollapsed}>
			<div className="flex w-dvw">
				{!isPublicEventPage ? <Navbar /> : null}
				<div className="w-full relative">
					{user && !isPublicEventPage && isMobile ? (
						<SidebarTrigger className="absolute top-3 left-3 z-50" />
					) : null}
					<main className="flex flex-col mx-auto max-w-screen-3xl min-h-full">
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
				</div>
			</div>
		</SidebarProvider>
	)
}
