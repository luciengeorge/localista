import {UserAdd01Icon, UserMinus01Icon} from '@hugeicons/react'
import {Link, useFetcher} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useCallback} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type action as guestsAction} from '~/routes/api+/guests+/route'
import {serialize} from '~/routes/contacts+'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
} from './ui/menubar'

export function GuestsBulkActions({
	selectedGuestIds,
	eventId,
}: {
	selectedGuestIds: string[]
	eventId: string
}) {
	const fetcher = useFetcher<typeof guestsAction>()
	const csrfToken = useAuthenticityToken()
	const handleOnClick = useCallback(
		(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
			e.preventDefault()
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('eventId', eventId)
			for (const id of selectedGuestIds) {
				formData.append('ids', id)
			}
			fetcher.submit(formData, {
				method: 'POST',
				action: '/api/guests',
			})
		},
		[csrfToken, eventId, fetcher, selectedGuestIds],
	)
	const searchParams = new URLSearchParams({
		redirectTo: `/events/${eventId}/guests`,
	})
	const contactsPath = ['/contacts', searchParams.toString()].join('?')
	const [query] = useQueryState('q')

	return (
		<div className="flex items-center sm:justify-center h-9">
			<Menubar>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer">
						<UserAdd01Icon className="size-4 mr-2" /> <span>Add guests</span>
					</MenubarTrigger>
					<MenubarContent>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={serialize({new: true, q: query})}>Add Manually</Link>
						</MenubarItem>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={contactsPath}>Add from CRM</Link>
						</MenubarItem>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={`/contacts/import?eventId=${eventId}`}>
								Add from CSV File
							</Link>
						</MenubarItem>
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer" asChild>
						<button
							type="button"
							onClick={handleOnClick}
							disabled={
								selectedGuestIds.length === 0 || fetcher.state !== 'idle'
							}
						>
							<UserMinus01Icon className="size-4 mr-2" />
							<span>Remove guests</span>
						</button>
					</MenubarTrigger>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
