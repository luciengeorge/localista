import {useLoaderData} from '@remix-run/react'
import {useIsMobile} from '~/hooks/use-mobile'
import {type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {Header} from './header'
import {Navbar} from './navbar'
import {SidebarInset, SidebarProvider} from './ui/sidebar'

export function MainLayout({children}: {children: React.ReactNode}) {
	const {user, isPublicEventPage, isAuthRoute, navbarCollapsed} =
		useLoaderData<typeof rootLoader>()
	const isMobile = useIsMobile()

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
						{user && !isPublicEventPage ? <Header /> : null}
						<main className="flex flex-col mx-auto max-w-screen-3xl w-full grow">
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
