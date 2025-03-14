import {
	Download04Icon,
	UserAdd01Icon,
	UserEdit01Icon,
	UserMinus01Icon,
} from '@hugeicons/react'
import {EventType, type Event} from '@prisma/client'
import {useQueryState} from 'nuqs'
import {useCallback, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {DropdownGuestCrmSub} from '~/components/guests/guests-list/add-from-crm-submenu'
import {Link} from '~/components/ui/link'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as guestsAction} from '~/routes/api+/guests+/route'
import {serialize} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc/misc'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarSub,
	MenubarSubContent,
	MenubarSubTrigger,
	MenubarTrigger,
} from '../../ui/menubar'

export function GuestsBulkActions({
	event,
	currentTab,
	crmView,
	selectedGuestIds,
	clearSelectedGuestIds,
}: {
	event: Pick<Event, 'id' | 'waitlistEnabledAt' | 'type'>
	currentTab: string | null
	crmView: 'list' | 'grid'
	selectedGuestIds: string[]
	clearSelectedGuestIds: () => void
}) {
	const isMobile = useIsMobile()
	const fetcher = useAsyncFetcher<typeof guestsAction>()
	const csrfToken = useAuthenticityToken()
	const [tab] = useQueryState('tab')
	const [q] = useQueryState('q')

	const [confirmBulkRemoveOpen, setConfirmBulkRemoveOpen] = useState(false)

	const ownedEvent = event.type === EventType.OWNED
	const thirdPartyEvent = event.type === EventType.THIRD_PARTY
	const waitlistEnabled = event.waitlistEnabledAt !== null

	const manageSelectedGuests = useCallback(
		async (intent: 'Approve' | 'Reject' | 'Going' | 'Not-Going' | 'Remove') => {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('eventId', event.id)
			formData.append('intent', intent)
			for (const id of selectedGuestIds) {
				formData.append('ids', id)
			}
			const data = await fetcher.submit(formData, {
				method: 'POST',
				action: '/api/guests',
			})
			if (data?.status === 'success') {
				clearSelectedGuestIds()
			}
		},
		[csrfToken, event.id, fetcher, selectedGuestIds, clearSelectedGuestIds],
	)

	const searchParams = new URLSearchParams({
		redirectTo: `/events/${event.id}/guests`,
	})
	const contactsPath = ['/contacts', searchParams.toString()].join('?')

	return isMobile ? null : (
		<>
			<div className="flex items-center sm:justify-center h-9">
				<Menubar className="overflow-x-scroll">
					<MenubarMenu>
						<Tooltip>
							<TooltipTrigger asChild>
								<MenubarTrigger
									disabled={selectedGuestIds.length === 0}
									className="flex items-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:!text-foreground shrink-0"
									asChild
								>
									<button type="button">
										<UserEdit01Icon className="size-4 mr-2" />{' '}
										<span>Manage guests</span>
									</button>
								</MenubarTrigger>
							</TooltipTrigger>
							<TooltipContent hidden={selectedGuestIds.length === 0}>
								{selectedGuestIds.length === 0
									? `Select guests ${crmView !== 'list' ? 'from list view ' : ''} to see these options`
									: undefined}
							</TooltipContent>
						</Tooltip>

						<MenubarContent>
							<Tooltip>
								<TooltipTrigger className="w-full text-unset" asChild>
									<MenubarSub>
										<MenubarSubTrigger
											disabled={
												!waitlistEnabled ||
												selectedGuestIds.length === 0 ||
												fetcher.state !== 'idle'
											}
										>
											Waitlist
										</MenubarSubTrigger>
										<MenubarSubContent>
											<MenubarItem
												className="w-full cursor-pointer disabled:opacity-50 disabled:!cursor-not-allowed"
												onClick={() => manageSelectedGuests('Approve')}
											>
												Approve
											</MenubarItem>
											<MenubarItem
												className="cursor-pointer hover:text-destructive disabled:opacity-50 disabled:cursor-not-allowed"
												onClick={() => manageSelectedGuests('Reject')}
											>
												Reject
											</MenubarItem>
										</MenubarSubContent>
									</MenubarSub>
								</TooltipTrigger>
								<TooltipContent side="right" hidden={!waitlistEnabled}>
									Available for events with a waitlist
								</TooltipContent>
							</Tooltip>

							<Tooltip>
								<TooltipTrigger className="w-full text-unset" asChild>
									<MenubarSub>
										<MenubarSubTrigger
											disabled={
												!ownedEvent ||
												selectedGuestIds.length === 0 ||
												fetcher.state !== 'idle'
											}
										>
											Mark As
										</MenubarSubTrigger>
										<MenubarSubContent>
											<MenubarItem
												disabled={
													selectedGuestIds.length === 0 ||
													fetcher.state !== 'idle'
												}
												className="w-full cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
												onClick={() => manageSelectedGuests('Going')}
											>
												Going
											</MenubarItem>
											<MenubarItem
												disabled={
													selectedGuestIds.length === 0 ||
													fetcher.state !== 'idle'
												}
												onClick={() => manageSelectedGuests('Not-Going')}
												className="w-full cursor-pointer hover:text-destructive disabled:opacity-50 disabled:cursor-not-allowed"
											>
												Not Going
											</MenubarItem>
										</MenubarSubContent>
									</MenubarSub>
								</TooltipTrigger>
								<TooltipContent side="right" hidden={ownedEvent}>
									Available for owned events
								</TooltipContent>
							</Tooltip>
						</MenubarContent>
					</MenubarMenu>
					<MenubarMenu>
						<MenubarTrigger className="cursor-pointer shrink-0">
							<UserAdd01Icon className="size-4 mr-2" /> <span>Add guests</span>
						</MenubarTrigger>
						<MenubarContent>
							<MenubarItem className="!block cursor-pointer" asChild>
								<Link
									to={`/events/${event.id}/guests/new${serialize({tab, q})}`}
								>
									Add Manually
								</Link>
							</MenubarItem>
							<MenubarItem className="!block cursor-pointer" asChild>
								<Link
									to={`/events/${event.id}/guests${thirdPartyEvent ? '' : '/new'}${serialize({tab, q, scan: true})}`}
								>
									Add from Scan
								</Link>
							</MenubarItem>
							<MenubarItem className="!block  cursor-pointer" asChild>
								<Link to={contactsPath}>Add from contacts</Link>
							</MenubarItem>
							<MenubarItem className="!block  cursor-pointer" asChild>
								<Link to={`/import?eventId=${event.id}`}>
									Add from CSV File
								</Link>
							</MenubarItem>
							<DropdownGuestCrmSub />
						</MenubarContent>
					</MenubarMenu>
					<MenubarMenu>
						<Tooltip>
							<TooltipTrigger asChild>
								<MenubarTrigger
									disabled={
										selectedGuestIds.length === 0 || fetcher.state !== 'idle'
									}
									className="cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
									asChild
								>
									<button
										type="button"
										onClick={() => setConfirmBulkRemoveOpen(true)}
									>
										<UserMinus01Icon
											className={cn('size-4 mx-1', {
												'text-destructive':
													selectedGuestIds.length > 0 &&
													fetcher.state === 'idle',
											})}
										/>
										<span className="sr-only">Remove selected guests</span>
									</button>
								</MenubarTrigger>
							</TooltipTrigger>
							<TooltipContent>
								{selectedGuestIds.length === 0
									? `Select guests  ${crmView !== 'list' ? 'from list view ' : ''}to remove them`
									: 'Remove selected guests'}
							</TooltipContent>
						</Tooltip>
					</MenubarMenu>
					<MenubarMenu>
						<Tooltip>
							<TooltipTrigger asChild>
								<Link
									to={`/api/events/${event.id}/guests/download.csv?tab=${currentTab}`}
									reloadDocument
									className="cursor-pointer"
								>
									<Download04Icon className="size-5" />
								</Link>
							</TooltipTrigger>
							<TooltipContent>Download guests</TooltipContent>
						</Tooltip>
						<MenubarTrigger asChild></MenubarTrigger>
					</MenubarMenu>
				</Menubar>
			</div>

			<ConfirmDialog
				open={confirmBulkRemoveOpen}
				setOpen={setConfirmBulkRemoveOpen}
				variant="destructive"
				onConfirm={() => manageSelectedGuests('Remove')}
				title="Remove guests"
				description="Are you sure you want to remove the selected guests?"
			/>
		</>
	)
}
