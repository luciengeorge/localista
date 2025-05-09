import {useLoaderData} from 'react-router'
import {type loader as rootLoader} from '~/root'
import {Header, HeaderProvider} from './header'
import {Navbar} from './navbar'
import {SidebarInset, SidebarProvider} from './ui/sidebar'

export function MainLayout({children}: {children: React.ReactNode}) {
	const {user, client, isPublicEventPage, navbarCollapsed} =
		useLoaderData<typeof rootLoader>()

	const isUnAuthenticated = !user || !client
	const sidebarHeaderHidden = isPublicEventPage || isUnAuthenticated

	return (
		<HeaderProvider>
			<SidebarProvider
				defaultOpen={navbarCollapsed}
				hidden={sidebarHeaderHidden}
			>
				{!sidebarHeaderHidden ? <Navbar /> : null}

				<SidebarInset className="w-full">
					{!sidebarHeaderHidden ? <Header /> : null}
					<div className="flex flex-1 flex-col gap-4 p-6 pt-10">{children}</div>
				</SidebarInset>
			</SidebarProvider>
		</HeaderProvider>
	)
}
