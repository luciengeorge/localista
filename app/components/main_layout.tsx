import {useLoaderData} from '@remix-run/react'
import {TouchProvider} from '~/providers/touch-provider'
import {type loader as rootLoader} from '~/root'
import {Header} from './header'
import {Navbar} from './navbar'
import {SidebarInset, SidebarProvider} from './ui/sidebar'

export function MainLayout({children}: {children: React.ReactNode}) {
	const {user, isPublicEventPage, navbarCollapsed} =
		useLoaderData<typeof rootLoader>()

	return (
		<TouchProvider>
			<SidebarProvider defaultOpen={navbarCollapsed}>
				{!isPublicEventPage ? (
					<>
						<Navbar />
					</>
				) : null}

				<SidebarInset className="w-full">
					{user && !isPublicEventPage ? <Header /> : null}

					<div className="flex flex-1 flex-col gap-4 p-4">{children}</div>
				</SidebarInset>
			</SidebarProvider>
		</TouchProvider>
	)
}
