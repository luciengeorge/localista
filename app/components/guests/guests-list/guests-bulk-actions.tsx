import {ArrowDown01Icon, UserAdd01Icon, UserMinus01Icon} from '@hugeicons/react'
import {Link, useFetcher} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useCallback} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as guestsAction} from '~/routes/api+/guests+/route'
import {serialize} from '~/routes/events+/$id+/guests'
import {DropdownGuestCrm} from '../../dropdown_guest_crm'
import {buttonVariants} from '../../ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from '../../ui/dropdown-menu'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
} from '../../ui/menubar'

export function GuestsBulkActions({
	selectedGuestIds,
	eventId,
}: {
	selectedGuestIds: string[]
	eventId: string
}) {
	const fetcher = useFetcher<typeof guestsAction>()
	const csrfToken = useAuthenticityToken()
	const [tab] = useQueryState('tab')
	const [q] = useQueryState('q')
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
	const isMobile = useIsMobile()

	if (isMobile) {
		return (
			<DropdownMenu>
				<DropdownMenuTrigger className={buttonVariants({variant: 'default'})}>
					More
					<ArrowDown01Icon
						type="sharp"
						className="text-muted-foreground size-4"
					/>
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					<DropdownMenuSub>
						<DropdownMenuSubTrigger>Add guests</DropdownMenuSubTrigger>
						<DropdownMenuSubContent>
							<DropdownMenuItem>
								<Link
									to={`/events/${eventId}/guests/new${serialize({tab, q})}`}
								>
									Add Manually
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem>
								<Link
									to={`/events/${eventId}/guests/new${serialize({tab, q, scan: true})}`}
								>
									Add from Document Scan
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem>
								<Link to={contactsPath}>Add from contacts</Link>
							</DropdownMenuItem>
							<DropdownMenuItem>
								<Link to={`/import?eventId=${eventId}`}>Add from CSV File</Link>
							</DropdownMenuItem>
						</DropdownMenuSubContent>
					</DropdownMenuSub>
					<DropdownMenuSeparator />
					<DropdownMenuSub>
						<DropdownMenuSubTrigger>Remove guests</DropdownMenuSubTrigger>
						<DropdownMenuSubContent>
							<DropdownMenuItem>
								<button
									type="button"
									onClick={handleOnClick}
									disabled={
										selectedGuestIds.length === 0 || fetcher.state !== 'idle'
									}
									className="disabled:opacity-50 disabled:cursor-not-allowed"
								>
									<UserMinus01Icon className="size-4 mr-2" />
									<span>Remove guests</span>
								</button>
							</DropdownMenuItem>
						</DropdownMenuSubContent>
					</DropdownMenuSub>
					<DropdownMenuSeparator />
					<DropdownGuestCrm />
				</DropdownMenuContent>
			</DropdownMenu>
		)
	}

	return (
		<div className="flex items-center sm:justify-center h-9">
			<Menubar>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer">
						<UserAdd01Icon className="size-4 mr-2" /> <span>Add guests</span>
					</MenubarTrigger>
					<MenubarContent>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={`/events/${eventId}/guests/new${serialize({tab, q})}`}>
								Add Manually
							</Link>
						</MenubarItem>
						<MenubarItem asChild className="cursor-pointer">
							<Link
								to={`/events/${eventId}/guests/new${serialize({tab, q, scan: true})}`}
							>
								Add from Document Scan
							</Link>
						</MenubarItem>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={contactsPath}>Add from contacts</Link>
						</MenubarItem>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={`/import?eventId=${eventId}`}>Add from CSV File</Link>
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
							className="disabled:opacity-50 disabled:cursor-not-allowed"
						>
							<UserMinus01Icon className="size-4 mr-2" />
							<span>Remove guests</span>
						</button>
					</MenubarTrigger>
				</MenubarMenu>
				<DropdownGuestCrm />
			</Menubar>
		</div>
	)
}
