import {
	DatabaseSync01Icon,
	Download04Icon,
	UserAdd01Icon,
	UserEdit01Icon,
	UserMinus01Icon,
} from '@hugeicons/react'
import {EventType, type Connection, type Event, type User} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useCallback, useMemo, useState} from 'react'
import {
	AuthenticityTokenInput,
	useAuthenticityToken,
} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {DropdownGuestCrmSub} from '~/components/guests/guests-list/add-from-crm-submenu'
import {HUBSPOT_PROVIDER_NAME} from '~/components/provider_connection_form'
import {Spinner} from '~/components/spinner'
import {Link} from '~/components/ui/link'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as guestsAction} from '~/routes/api+/guests+/route'
import {type action as pushToCrmAction} from '~/routes/api+/oauth+/resources'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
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
	user,
	connection,
	event,
	currentTab,
	crmView,
	selectedGuestIds,
	clearSelectedGuestIds,
}: {
	user: Partial<User>
	event: Pick<Event, 'id' | 'waitlistEnabledAt' | 'type'>
	currentTab: string | null
	crmView: 'list' | 'grid'
	selectedGuestIds: string[]
	clearSelectedGuestIds: () => void
	connection?: Connection
}) {
	const isMobile = useIsMobile()
	const fetcher = useAsyncFetcher<typeof guestsAction>()
	const pushToCrmFetcher = useFetcher<typeof pushToCrmAction>()
	const csrfToken = useAuthenticityToken()
	const [tab] = useQueryState('tab')
	const [q] = useQueryState('q')

	const [confirmBulkRemoveOpen, setConfirmBulkRemoveOpen] = useState(false)

	const ownedEvent = event.type === EventType.OWNED
	const thirdPartyEvent = event.type === EventType.THIRD_PARTY
	const waitlistEnabled = event.waitlistEnabledAt !== null
	const tabOptions = TabsSchema.options.filter(tab => {
		if (event.type === EventType.OWNED && event.waitlistEnabledAt) {
			return (
				tab !== TabsSchema.Values.recentlyScanned &&
				tab !== TabsSchema.Values.bookedMeetings
			)
		} else if (event.type === EventType.OWNED) {
			return (
				tab !== TabsSchema.Values.waitlist && tab !== TabsSchema.Values.rejected
			)
		} else {
			return (
				tab === TabsSchema.Values.recentlyScanned ||
				tab === TabsSchema.Values.bookedMeetings
			)
		}
	})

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

	const btnPushCrmContent = useMemo(() => {
		if (!selectedGuestIds.length)
			return `Select guests ${crmView !== 'list' ? 'from list view ' : ''} to push to CRM`
		if (!connection) return 'Connect your CRM to push contacts'
		if (
			connection.providerName.toLowerCase() === HUBSPOT_PROVIDER_NAME &&
			!user.hubspotUserId
		)
			return "Sorry, we couldn't find you on your CRM provider in order to push new contacts"

		return null
	}, [selectedGuestIds, crmView, user, connection])

	const searchParams = new URLSearchParams({
		redirectTo: `/events/${event.id}/guests`,
	})
	const contactsPath = ['/contacts', searchParams.toString()].join('?')

	return isMobile ? null : (
		<>
			<div className="flex items-center sm:justify-center h-9">
				<Menubar className="overflow-x-auto">
					<MenubarMenu>
						<Tooltip>
							<TooltipTrigger asChild>
								<MenubarTrigger
									disabled={selectedGuestIds.length === 0}
									className="flex items-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:!text-foreground shrink-0"
								>
									<UserEdit01Icon className="size-4 mr-2" />{' '}
									<span>Manage guests</span>
								</MenubarTrigger>
							</TooltipTrigger>
							<TooltipContent hidden={selectedGuestIds.length !== 0}>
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
									className="!ring-0"
								>
									Add Manually
								</Link>
							</MenubarItem>
							<MenubarItem className="!block cursor-pointer" asChild>
								<Link
									to={`/events/${event.id}/guests${thirdPartyEvent ? '' : '/new'}${serialize({tab, q, scan: true})}`}
									className="!ring-0"
								>
									Add from Scan
								</Link>
							</MenubarItem>
							<MenubarItem className="!block  cursor-pointer" asChild>
								<Link to={contactsPath} className="!ring-0">
									Add from contacts
								</Link>
							</MenubarItem>
							<MenubarItem className="!block  cursor-pointer" asChild>
								<Link to={`/import?eventId=${event.id}`} className="!ring-0">
									Add from CSV File
								</Link>
							</MenubarItem>
							<DropdownGuestCrmSub />
						</MenubarContent>
					</MenubarMenu>
					<MenubarMenu>
						<div tabIndex={0} className="shrink-0">
							<pushToCrmFetcher.Form
								action="/api/oauth/resources"
								method="POST"
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<input
									type="hidden"
									name="payload"
									value={
										selectedGuestIds.length
											? JSON.stringify(selectedGuestIds)
											: undefined
									}
								/>
								<input type="hidden" name="schema" value="contact" />

								<Tooltip>
									<TooltipTrigger asChild>
										<MenubarTrigger
											disabled={
												btnPushCrmContent !== null ||
												pushToCrmFetcher.state !== 'idle'
											}
											type="submit"
											className="cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
										>
											<DatabaseSync01Icon className="size-4 mr-2" /> Push to CRM
											<Spinner
												className="text-primary ml-2"
												active={pushToCrmFetcher.state !== 'idle'}
											/>
										</MenubarTrigger>
									</TooltipTrigger>
									<TooltipContent hidden={!btnPushCrmContent}>
										{btnPushCrmContent}
									</TooltipContent>
								</Tooltip>
							</pushToCrmFetcher.Form>
						</div>
					</MenubarMenu>
					<MenubarMenu>
						<Tooltip>
							<TooltipTrigger asChild>
								<MenubarTrigger
									disabled={
										selectedGuestIds.length === 0 || fetcher.state !== 'idle'
									}
									className="cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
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
										Remove guests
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
						<MenubarTrigger className="cursor-pointer shrink-0">
							<Download04Icon className="size-4 mr-2" /> <span>Download</span>
						</MenubarTrigger>
						<MenubarContent>
							{tabOptions.map(option => (
								<MenubarItem key={option}>
									<Link
										to={`/api/events/${event.id}/guests/download.csv?tab=${option}`}
										reloadDocument
										className="cursor-pointer"
									>
										Export {capitalCase(option)} guests
									</Link>
								</MenubarItem>
							))}
						</MenubarContent>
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
