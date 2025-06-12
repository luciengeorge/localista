import {ConfirmDialog} from '@/components/confirm_dialog'
import {ImportContactFromCrm} from '@/components/guests/guests-list/add-from-crm-submenu'
import {HUBSPOT_PROVIDER_NAME} from '@/components/provider-connection-form'
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {useIsMobile} from '@/hooks/use-mobile'
import {type action as guestsAction} from '@/routes/api+/guests+/route'
import {type action as pushToCrmAction} from '@/routes/api+/oauth+/resources'
import {serialize, TabsSchema} from '@/routes/events+/$id+/guests'
import {cn} from '@/utils/misc/misc'
import {
	DatabaseSync01Icon,
	Download04Icon,
	UserAdd01Icon,
	UserEdit01Icon,
	UserMinus01Icon,
} from '@hugeicons/react'
import {EventType, type Connection, type Event, type User} from '@prisma/client'
import {capitalCase} from 'change-case'
import {LoaderCircle} from 'lucide-react'
import {useQueryState} from 'nuqs'
import {useCallback, useMemo, useState} from 'react'
import {Link, useFetcher} from 'react-router'
import {
	AuthenticityTokenInput,
	useAuthenticityToken,
} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {Button} from '../../ui/button'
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
import {ScrollArea} from '../../ui/scroll-area'

export function GuestsBulkActions({
	user,
	connection,
	event,
	crmView,
	selectedGuestIds,
	clearSelectedGuestIds,
}: {
	user: Partial<User>
	event: Pick<Event, 'id' | 'waitlistEnabledAt' | 'type'>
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
			<ScrollArea
				className="h-9 w-1/2 grow"
				dir="ltr"
				showScrollbar={false}
				hideOverflow={false}
			>
				<Menubar className="h-9 border-transparent bg-transparent">
					<MenubarMenu>
						<Tooltip>
							<TooltipTrigger asChild>
								<MenubarTrigger
									disabled={selectedGuestIds.length === 0}
									asChild
								>
									<Button
										type="button"
										variant="default"
										className="rounded-xl"
									>
										<UserEdit01Icon className="mr-2 size-4" />{' '}
										<span>Manage guests</span>
									</Button>
								</MenubarTrigger>
							</TooltipTrigger>
							<TooltipContent hidden={selectedGuestIds.length !== 0}>
								{selectedGuestIds.length === 0
									? `Select guests ${crmView !== 'list' ? 'from list view ' : ''} to see these options`
									: undefined}
							</TooltipContent>
						</Tooltip>

						<MenubarContent hidden={selectedGuestIds.length === 0}>
							<Tooltip>
								<TooltipTrigger className="text-unset w-full" asChild>
									<MenubarSub>
										<MenubarSubTrigger
											disabled={
												!waitlistEnabled ||
												selectedGuestIds.length === 0 ||
												fetcher.state !== 'idle'
											}
											asChild
										>
											<Button
												type="button"
												variant="default"
												className="rounded-xl"
											>
												Waitlist
											</Button>
										</MenubarSubTrigger>
										<MenubarSubContent>
											<MenubarItem
												className="w-full cursor-pointer disabled:!cursor-not-allowed disabled:opacity-50"
												onClick={() => manageSelectedGuests('Approve')}
											>
												Approve
											</MenubarItem>
											<MenubarItem
												className="cursor-pointer hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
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
								<TooltipTrigger className="text-unset w-full" asChild>
									<MenubarSub>
										<MenubarSubTrigger
											disabled={
												!ownedEvent ||
												selectedGuestIds.length === 0 ||
												fetcher.state !== 'idle'
											}
											asChild
										>
											<Button
												type="button"
												variant="default"
												className="rounded-xl"
											>
												Mark As
											</Button>
										</MenubarSubTrigger>
										<MenubarSubContent>
											<MenubarItem
												disabled={
													selectedGuestIds.length === 0 ||
													fetcher.state !== 'idle'
												}
												className="w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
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
												className="w-full cursor-pointer hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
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
						<MenubarTrigger className="shrink-0 cursor-pointer" asChild>
							<Button type="button" variant="default" className="rounded-xl">
								<UserAdd01Icon className="mr-2 size-4" />
								<span>Add guests</span>
							</Button>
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
							<MenubarItem className="!block cursor-pointer" asChild>
								<Link to={contactsPath} className="!ring-0">
									Add from contacts
								</Link>
							</MenubarItem>
							<MenubarItem className="!block cursor-pointer" asChild>
								<Link to={`/import?eventId=${event.id}`} className="!ring-0">
									Add from CSV File
								</Link>
							</MenubarItem>
							<ImportContactFromCrm />
						</MenubarContent>
					</MenubarMenu>
					<MenubarMenu>
						<div className="shrink-0">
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
											asChild
										>
											<Button
												type="button"
												variant="default"
												className="rounded-xl"
											>
												<DatabaseSync01Icon className="mr-2 size-4" /> Push to
												CRM
												{pushToCrmFetcher.state !== 'idle' ? (
													<LoaderCircle className="ml-2 text-primary" />
												) : null}
											</Button>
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
									className="shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-inherit"
									asChild
								>
									<Button
										type="button"
										variant="default"
										className="rounded-xl"
										onClick={() => setConfirmBulkRemoveOpen(true)}
									>
										<UserMinus01Icon
											className={cn('mx-1 size-4', {
												'text-destructive':
													selectedGuestIds.length > 0 &&
													fetcher.state === 'idle',
											})}
										/>
										Remove guests
									</Button>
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
						<MenubarTrigger asChild>
							<Button type="button" variant="default" className="rounded-xl">
								<Download04Icon className="mr-2 size-4" />
								<span>Download</span>
							</Button>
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
			</ScrollArea>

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
