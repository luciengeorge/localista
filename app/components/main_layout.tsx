import {useLoaderData} from '@remix-run/react'
import {type loader as rootLoader} from '~/root'
import {cn} from '~/utils/misc'
import {Header} from './header'
import {Navbar} from './navbar'
import {SidebarInset, SidebarProvider} from './ui/sidebar'

export function MainLayout({children}: {children: React.ReactNode}) {
	const {user, isPublicEventPage, isAuthRoute, navbarCollapsed} =
		useLoaderData<typeof rootLoader>()

	return (
		<SidebarProvider defaultOpen={navbarCollapsed}>
			<div className="flex w-dvw">
				{!isPublicEventPage ? (
					<>
						<Navbar />
					</>
				) : null}
				<div className="w-full relative overflow-x-hidden">
					<SidebarInset className="w-full">
						{user && !isPublicEventPage ? <Header /> : null}
						<main className="flex flex-col mx-auto max-w-screen-3xl w-full grow">
							<div
								className={cn('p-4 sm:p-6 lg:p-8 flex flex-col grow', {
									'items-center justify-center': isAuthRoute,
								})}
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
