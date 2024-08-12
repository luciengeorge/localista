import {Link} from '@remix-run/react'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
} from './ui/menubar'

interface ContactsBulkActionsProps {
	selectedContactIds: Set<string>
}

export function ContactsBulkActions({
	selectedContactIds,
}: ContactsBulkActionsProps) {
	if (selectedContactIds.size === 0) {
		return null
	}

	return (
		<div className="flex items-center justify-center h-9">
			<Menubar>
				<MenubarMenu>
					<MenubarTrigger>Add to event</MenubarTrigger>
					<MenubarContent>
						<MenubarItem asChild className="cursor-pointer">
							<Link to="/events">Events</Link>
						</MenubarItem>
					</MenubarContent>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
