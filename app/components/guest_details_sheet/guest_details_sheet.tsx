import {
	CallEnd01Icon,
	Cancel01Icon,
	EyeIcon,
	Logout01Icon,
	MinusSignIcon,
	PlusSignIcon,
	UserCheck02Icon,
} from '@hugeicons/react'
import {Await, Link, useFetcher, useNavigate} from '@remix-run/react'
import {parseAsBoolean, parseAsInteger, useQueryState} from 'nuqs'
import {Suspense, useEffect, useRef} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {ContactAvatar} from '~/components/contact_avatar'
import {CustomContactPanelData} from '~/components/custom_contact_panel_data'
import {ConversationCard} from '~/components/guest_details_sheet/conversation_card'
import {NewNoteCard} from '~/components/guest_details_sheet/new_note_card'
import {NoteCard} from '~/components/guest_details_sheet/note_card'
import {Badge} from '~/components/ui/badge'
import {Button, buttonVariants} from '~/components/ui/button'
import {ScrollArea} from '~/components/ui/scroll-area'
import {
	Sheet,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {Skeleton} from '~/components/ui/skeleton'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {type action as endConversationAction} from '~/routes/api+/conversations+/$id.end'
import {type action as createConversationAction} from '~/routes/api+/conversations+/route'
import {type loader as guestLoader} from '~/routes/api+/guests+/$id'
import {type action as checkInAction} from '~/routes/api+/guests+/check-in'
import {type action as notGoingAction} from '~/routes/api+/guests+/not-going'
import {
	type LoaderReturnType,
	serialize,
	TabsSchema,
} from '~/routes/events+/$id+/guests'
import {cn, formatDate} from '~/utils/misc'
import {ConfirmDialog} from '../confirm_dialog'
import {ContactEdit} from '../contact_edit'

export function GuestDetailsSheet({
	userId,
	eventId,
	contact,
}: {
	userId: string
	eventId: string
	contact: LoaderReturnType['contact']
}) {
	const [highlightedConversation, setHighlightedConversation] = useQueryState(
		'highlightedConversation',
		parseAsInteger,
	)
	const [currentTab, setCurrentTab] = useQueryState('detailsTab')
	const [guestId] = useQueryState('guestId')
	const [editParam] = useQueryState('edit', parseAsBoolean)
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [query] = useQueryState('q')
	const [noteCreateMode] = useQueryState('noteCreateMode', parseAsBoolean)
	const navigate = useNavigate()
	const fetcher = useFetcher<typeof guestLoader>()
	const [revalidateGuest, setRevalidateGuest] = useQueryState(
		'revalidateGuest',
		parseAsBoolean,
	)

	const tabs = [
		{
			value: 'about',
			label: 'About this contact',
		},
		{
			value: 'notes',
			label: 'Notes',
		},
		{
			value: 'conversations',
			label: 'Conversations',
		},
	]

	const checkInFormRef = useRef<HTMLFormElement | null>(null)
	const checkInFetcher = useFetcher<typeof checkInAction>({
		key: `check-in-guest-${guestId}`,
	})

	const notGoingFormRef = useRef<HTMLFormElement | null>(null)
	const notGoingFetcher = useFetcher<typeof notGoingAction>({
		key: `not-going-guest-${guestId}`,
	})

	const conversationCreateFormRef = useRef<HTMLFormElement | null>(null)
	const conversationCreateFetcher =
		useFetcher<typeof createConversationAction>()

	const conversationEndFormRef = useRef<HTMLFormElement | null>(null)
	const conversationEndFetcher = useFetcher<typeof endConversationAction>()

	const breakpoint = useBreakpoint()
	const guest =
		fetcher.data?.status === 'success' ? fetcher.data.guest : undefined

	const loading =
		(fetcher.state !== 'idle' && (!fetcher.data || guest?.id !== guestId)) ||
		!contact
	const error = fetcher.data && fetcher.data.status === 'error'

	const conversations =
		guest?.conversations.sort(
			(a, b) => b.startedAt.getTime() - a.startedAt.getTime(),
		) ?? []
	const activeConversations =
		conversations.filter(conversation => !conversation.endedAt) ?? []
	const pastConversations =
		conversations.filter(conversation => conversation.endedAt) ?? []

	const userActiveConversation = activeConversations.find(
		conv => conv.user.id === userId,
	)

	const allNotes = (
		conversations.map(conversation => conversation.notes).flat() ?? []
	).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

	function checkInSubmit() {
		if (
			!guest ||
			!eventId ||
			checkInFetcher.state !== 'idle' ||
			!checkInFormRef.current
		)
			return
		checkInFetcher.submit(checkInFormRef.current)
	}

	function notGoingSubmit() {
		if (
			!guest ||
			!eventId ||
			notGoingFetcher.state !== 'idle' ||
			!notGoingFormRef.current
		)
			return
		notGoingFetcher.submit(notGoingFormRef.current)
	}

	function conversationCreateSubmit() {
		if (
			!guest ||
			conversationCreateFetcher.state !== 'idle' ||
			!conversationCreateFormRef.current
		)
			return
		conversationCreateFetcher.submit(conversationCreateFormRef.current)
	}

	function conversationEndSubmit() {
		if (
			!userActiveConversation ||
			conversationEndFetcher.state !== 'idle' ||
			!conversationEndFormRef.current
		)
			return
		conversationEndFetcher.submit(conversationEndFormRef.current)
	}

	useEffect(() => {
		if (!guestId) return
		if (error) return
		if (
			fetcher.state === 'idle' &&
			(!fetcher.data || guest?.id !== guestId || revalidateGuest)
		) {
			fetcher.load(`/api/guests/${guestId}`)
			setRevalidateGuest(null)
		}
	}, [guest?.id, guestId, fetcher, error, revalidateGuest, setRevalidateGuest])

	useEffect(() => {
		if (
			notGoingFetcher.state === 'idle' &&
			notGoingFetcher.data?.status === 'success'
		) {
			// TODO workaround to reset fetcher
			notGoingFetcher.submit({}, {action: '/api/fetcher/reset', method: 'POST'})
			serialize({guestId: null, tab, q: query})
		}
	}, [notGoingFetcher, query, tab])

	useEffect(() => {
		if (
			checkInFetcher.state === 'idle' &&
			checkInFetcher.data?.status === 'success'
		) {
			// TODO workaround to reset fetcher
			checkInFetcher.submit({}, {action: '/api/fetcher/reset', method: 'POST'})
			serialize({guestId: null, tab, q: query})
		}
	}, [checkInFetcher, guestId, query, tab])

	return (
		<Sheet
			open={Boolean(guestId)}
			onOpenChange={open => {
				if (!open) {
					navigate(serialize({tab, q: query}))
				}
			}}
		>
			<SheetContent
				className="rounded-t-3xl md:rounded-none height-85 md:fullscreen flex flex-col"
				side={breakpoint.md ? 'right' : 'bottom'}
				forceMount
			>
				{editParam ? (
					<ContactEdit contact={contact} />
				) : (
					<Tabs
						value={currentTab ?? 'about'}
						onValueChange={setCurrentTab}
						defaultValue="about"
						className="mx-auto flex flex-col w-full h-full grow p-6 overflow-hidden"
					>
						{error ? (
							<SheetHeader>
								<SheetTitle>
									Error loading guest details. Please try again.
								</SheetTitle>
							</SheetHeader>
						) : (
							<Suspense>
								<Await resolve={contact}>
									{contact =>
										contact ? (
											<>
												<SheetHeader className="items-center gap-x-2">
													<div className="flex md:flex-col items-center justify-between w-full">
														<div className="flex items-center gap-x-2 md:flex-col">
															{loading ? (
																<Skeleton className="size-12 rounded-full" />
															) : (
																<ContactAvatar
																	contact={contact}
																	className="size-12"
																/>
															)}
															<SheetTitle>
																{`${contact.firstName} ${contact.lastName}`}
															</SheetTitle>
														</div>
														<div className="flex md:flex-col items-center gap-x-2">
															<img
																src={guest?.qrCodeUrl}
																alt="Guest QR code"
																className="size-16 md:size-32"
															/>
															<Link
																to={serialize({
																	edit: true,
																	guestId: guest?.id,
																	detailsTab: currentTab,
																	tab,
																	q: query,
																})}
																className={buttonVariants({variant: 'default'})}
															>
																Edit
															</Link>
														</div>
													</div>
													<ScrollArea dir="ltr" className="w-full">
														<TabsList className="bg-transparent flex items-center justify-start flex-nowrap h-auto space-y-1">
															{tabs.map(tab => (
																<TabsTrigger
																	key={`${tab.value}-tab`}
																	value={tab.value}
																	className="!bg-transparent border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2"
																>
																	<span>{tab.label}</span>
																	{tab.value === 'notes' ? (
																		<span
																			className={cn(
																				allNotes.length > 0
																					? 'text-primary'
																					: 'text-gray-500',
																			)}
																		>
																			<div className="bg-secondary-100 shrink-0 min-w-5 px-1 py-1 rounded">
																				{allNotes.length}
																			</div>
																		</span>
																	) : tab.value === 'conversations' ? (
																		<span
																			className={cn(
																				'relative',
																				conversations.length > 0
																					? 'text-primary'
																					: 'text-gray-500',
																			)}
																		>
																			{activeConversations.length > 0 ? (
																				<div className="size-2 bg-green-500 rounded-full absolute top-0 right-0 translate-x-1/2 -translate-y-1/2" />
																			) : null}
																			<div className="bg-secondary-100 shrink-0 min-w-5 px-1 py-1 rounded">
																				{conversations.length}
																			</div>
																		</span>
																	) : null}
																</TabsTrigger>
															))}
														</TabsList>
													</ScrollArea>
												</SheetHeader>

												<TabsContent
													key="about-tab-content"
													value="about"
													className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:h-1/2 data-[state=active]:grow"
												>
													<>
														<ScrollArea className="w-full h-1/2 flex-grow">
															<div className="flex flex-col gap-y-2">
																<div className="py-5 sm:px-0 sm:py-0">
																	<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
																		<div className="sm:flex sm:px-6 sm:py-5 items-center">
																			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
																				Email
																			</dt>
																			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
																				{loading ? (
																					<Skeleton className="h-3 grow rounded-full " />
																				) : (
																					<Link
																						to={`mailto:${contact.email}`}
																						className="text-sm text-gray-500"
																					>
																						{contact.email}
																					</Link>
																				)}
																			</dd>
																		</div>
																		<div className="sm:flex sm:px-6 sm:py-5 items-center">
																			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
																				Bio
																			</dt>
																			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
																				{loading ? (
																					<div className="flex flex-col gap-2">
																						<Skeleton className="h-3 grow rounded-full " />
																					</div>
																				) : (
																					<p>
																						{contact.description || (
																							<MinusSignIcon className="text-gray-400" />
																						)}
																					</p>
																				)}
																			</dd>
																		</div>
																		<div className="sm:flex sm:px-6 sm:py-5 items-center">
																			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
																				Phone
																			</dt>
																			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
																				{loading ? (
																					<Skeleton className="h-3 grow rounded-full " />
																				) : (
																					<span>
																						{contact.phone ? (
																							<Link to={`tel:${contact.phone}`}>
																								{parsePhoneNumber(
																									contact.phone,
																								)?.formatInternational() ||
																									contact.phone}
																							</Link>
																						) : (
																							<MinusSignIcon className="text-gray-400" />
																						)}
																					</span>
																				)}
																			</dd>
																		</div>
																		<div className="sm:flex sm:px-6 sm:py-5 items-center">
																			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
																				Birthday
																			</dt>
																			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
																				{loading ? (
																					<Skeleton className="h-3 grow rounded-full " />
																				) : (
																					<span>
																						{contact.birthdate ? (
																							<time
																								dateTime={contact.birthdate}
																							>
																								{formatDate(contact.birthdate)}
																							</time>
																						) : (
																							<MinusSignIcon className="text-gray-400" />
																						)}
																					</span>
																				)}
																			</dd>
																		</div>
																		<div className="sm:flex sm:px-6 sm:py-5 items-center">
																			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
																				Instagram Handle
																			</dt>
																			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
																				{loading ? (
																					<Skeleton className="h-3 grow rounded-full " />
																				) : (
																					<span>
																						{contact.instagramHandle || (
																							<MinusSignIcon className="text-gray-400" />
																						)}
																					</span>
																				)}
																			</dd>
																		</div>
																		<div className="sm:flex sm:px-6 sm:py-5 items-center">
																			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
																				Tags
																			</dt>
																			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
																				{loading ? (
																					<Skeleton className="h-3 grow rounded-full " />
																				) : contact.contactTags.length === 0 ? (
																					<MinusSignIcon className="text-gray-400" />
																				) : (
																					<div className="flex flex-wrap gap-2">
																						{contact.contactTags.map(
																							contactTag => (
																								<Badge key={contactTag.id}>
																									{contactTag.tag.name}
																								</Badge>
																							),
																						)}
																					</div>
																				)}
																			</dd>
																		</div>
																		{contact?.client.customFields.map(
																			customField => (
																				<CustomContactPanelData
																					customField={customField}
																					loading={loading}
																					contactId={contact?.id}
																					key={customField.id}
																				/>
																			),
																		)}
																	</dl>
																</div>
															</div>
														</ScrollArea>
														<SheetFooter className="pt-2 border-t border-muted !flex-col gap-y-2">
															{guest ? (
																<>
																	{guest.checkedIn ? (
																		<div className="w-full flex items-center gap-x-2">
																			{!userActiveConversation ? (
																				<conversationCreateFetcher.Form
																					ref={conversationCreateFormRef}
																					action="/api/conversations"
																					method="POST"
																					className="w-full"
																				>
																					<AuthenticityTokenInput />
																					<HoneypotInputs />
																					<input
																						type="hidden"
																						name="eventId"
																						value={eventId}
																					/>
																					<input
																						type="hidden"
																						name="guestId"
																						value={guest.id}
																					/>
																					<Button
																						type="button"
																						disabled={
																							conversationCreateFetcher.state !==
																							'idle'
																						}
																						variant="primary"
																						className="w-full"
																						onClick={conversationCreateSubmit}
																					>
																						<span>New Conversation</span>
																						<PlusSignIcon />
																					</Button>
																				</conversationCreateFetcher.Form>
																			) : (
																				<div className="w-full flex flex-col sm:flex-row sm:items-center gap-2">
																					<Button
																						type="button"
																						variant="primary"
																						className="grow flex items-center gap-x-2"
																						onClick={() =>
																							setCurrentTab('conversations')
																						}
																					>
																						<span>
																							View Active Conversation
																						</span>
																						<EyeIcon className="size-4" />
																					</Button>
																					<ConfirmDialog
																						title="End this Conversation?"
																						description="Are you sure you want to end this
																				conversation? This action is
																				permanent and cannot be undone."
																						variant="warning"
																						onConfirm={conversationEndSubmit}
																					>
																						<conversationEndFetcher.Form
																							ref={conversationEndFormRef}
																							action={`/api/conversations/${userActiveConversation.id}/end`}
																							method="POST"
																						>
																							<AuthenticityTokenInput />
																							<HoneypotInputs />
																							<Button
																								type="button"
																								variant="warning"
																								className="flex items-center gap-x-2 w-full sm:w-fit"
																							>
																								<span>End</span>
																								<CallEnd01Icon className="size-4" />
																							</Button>
																						</conversationEndFetcher.Form>
																					</ConfirmDialog>
																				</div>
																			)}
																		</div>
																	) : null}
																	<div
																		className={cn(
																			'w-full !ml-0 grid gap-2 items-center',
																			!guest.checkedIn && !guest.checkedOut
																				? 'grid-cols-2'
																				: 'grid-cols-1',
																		)}
																	>
																		<checkInFetcher.Form
																			ref={checkInFormRef}
																			action="/api/guests/check-in"
																			method="POST"
																		>
																			<AuthenticityTokenInput />
																			<HoneypotInputs />
																			<input
																				name="guestId"
																				value={guest.id}
																				type="hidden"
																			/>
																			<input
																				name="eventId"
																				value={eventId}
																				type="hidden"
																			/>
																			{!guest.checkedIn ? (
																				<Button
																					type="button"
																					variant="primary"
																					disabled={
																						checkInFetcher.state !== 'idle'
																					}
																					onClick={checkInSubmit}
																					className="flex items-center gap-x-2 w-full"
																				>
																					<span>
																						Check In
																						{guest.checkedOut ? ' Again' : ''}
																					</span>
																					<UserCheck02Icon className="w-4 h-auto aspect-square" />
																				</Button>
																			) : (
																				<ConfirmDialog
																					title={`Check-Out ${guest.contact.firstName} ${guest.contact.lastName}?`}
																					description="Are you sure you want to check out this
                                          guest? This action is permanent
                                          and cannot be undone."
																					variant="warning"
																					onConfirm={checkInSubmit}
																				>
																					<Button
																						type="button"
																						variant="outline"
																						disabled={
																							checkInFetcher.state !== 'idle'
																						}
																						className="flex items-center gap-x-2 w-full"
																					>
																						<span>Check Out</span>
																						<Logout01Icon className="w-4 h-auto aspect-square" />
																					</Button>
																				</ConfirmDialog>
																			)}
																		</checkInFetcher.Form>
																		{!guest.checkedIn && !guest.checkedOut ? (
																			<notGoingFetcher.Form
																				ref={notGoingFormRef}
																				action="/api/guests/not-going"
																				method="POST"
																			>
																				<AuthenticityTokenInput />
																				<HoneypotInputs />
																				<input
																					name="guestId"
																					value={guest.id}
																					type="hidden"
																				/>
																				<input
																					name="eventId"
																					value={eventId}
																					type="hidden"
																				/>
																				<ConfirmDialog
																					title="Are you sure?"
																					description="Marking guest as not going will remove
                                  them from this guest management list."
																					variant="destructive"
																					onConfirm={notGoingSubmit}
																				>
																					<Button
																						className="w-full"
																						type="button"
																						variant="default"
																					>
																						Mark as not going
																					</Button>
																				</ConfirmDialog>
																			</notGoingFetcher.Form>
																		) : null}
																	</div>
																</>
															) : null}
														</SheetFooter>
													</>
												</TabsContent>
												<TabsContent
													key="notes-tab-content"
													value="notes"
													className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:h-1/2 data-[state=active]:grow"
												>
													<>
														<ScrollArea className="w-full h-1/2 flex-grow">
															<div className="flex flex-col gap-y-2">
																{noteCreateMode ? (
																	<NewNoteCard
																		conversation={userActiveConversation!}
																	/>
																) : null}
																{highlightedConversation ? (
																	<button
																		type="button"
																		aria-label={`Unhighlight conversation ${highlightedConversation}`}
																		onClick={() =>
																			setHighlightedConversation(null)
																		}
																		className="flex items-center gap-x-1 mx-auto !outline-none"
																	>
																		<span className="text-xs text-primary">
																			Conversation #{highlightedConversation}{' '}
																			Highlighted
																		</span>
																		<Cancel01Icon className="size-4 text-primary" />
																	</button>
																) : null}
																{allNotes.length > 0 ? (
																	<>
																		{allNotes.map(note => (
																			<NoteCard
																				key={`note-${note.id}`}
																				note={note}
																			/>
																		))}
																	</>
																) : !noteCreateMode ? (
																	<div>
																		<p className="text-center">
																			No notes found
																		</p>
																		<p className="text-center text-xs text-secondary mt-1">
																			add notes to a{' '}
																			<button
																				type="button"
																				className="outline-none text-xs inline text-primary hover:opacity-85 transition-opacity"
																				onClick={() =>
																					setCurrentTab('conversations')
																				}
																			>
																				conversation
																			</button>{' '}
																			to see them here
																		</p>
																	</div>
																) : null}
															</div>
														</ScrollArea>
													</>
												</TabsContent>
												<TabsContent
													key="conversations-tab-content"
													value="conversations"
													className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:h-1/2 data-[state=active]:grow"
												>
													<ScrollArea className="w-full h-1/2 flex-grow">
														<div className="flex flex-col gap-y-2">
															{conversations.length > 0 ? (
																<>
																	<p>Active</p>
																	{activeConversations.length > 0 ? (
																		<>
																			{activeConversations.map(conversation => (
																				<ConversationCard
																					key={`conversation-${conversation.id}`}
																					userId={userId}
																					conversation={conversation}
																				/>
																			))}
																		</>
																	) : (
																		<p className="my-2 text-secondary">
																			No active conversations
																		</p>
																	)}
																	<p>Past</p>
																	{pastConversations.length > 0 ? (
																		<>
																			{pastConversations.map(conversation => (
																				<ConversationCard
																					key={`conversation-${conversation.id}`}
																					userId={userId}
																					conversation={conversation}
																				/>
																			))}
																		</>
																	) : (
																		<p className="my-2 text-secondary">
																			No past conversations
																		</p>
																	)}
																</>
															) : (
																<div>
																	<p className="text-center">
																		No conversations found
																	</p>
																	{guest?.checkedIn ? (
																		<p className="text-center text-xs font-light text-secondary mb-4">
																			get started by creating a{' '}
																			<button
																				type="button"
																				disabled={
																					conversationCreateFetcher.state !==
																					'idle'
																				}
																				className="outline-none text-xs inline text-primary hover:opacity-85 transition-opacity"
																				onClick={conversationCreateSubmit}
																			>
																				new
																			</button>{' '}
																			conversation
																		</p>
																	) : (
																		<p className="text-center text-xs text-secondary mt-1">
																			<button
																				type="button"
																				className="outline-none text-xs inline text-primary hover:opacity-85 transition-opacity"
																				onClick={() => setCurrentTab('about')}
																			>
																				check-in
																			</button>{' '}
																			this guest before creating a conversation
																		</p>
																	)}
																</div>
															)}
														</div>
													</ScrollArea>
													{guest?.checkedIn && !userActiveConversation ? (
														<SheetFooter className="pt-2 border-t border-muted !flex-col gap-y-2">
															<conversationCreateFetcher.Form
																ref={conversationCreateFormRef}
																action="/api/conversations"
																method="POST"
															>
																<AuthenticityTokenInput />
																<HoneypotInputs />
																<input
																	type="hidden"
																	name="eventId"
																	value={eventId}
																/>
																<input
																	type="hidden"
																	name="guestId"
																	value={guest.id}
																/>
																<Button
																	type="button"
																	disabled={
																		conversationCreateFetcher.state !== 'idle'
																	}
																	variant="outline"
																	className="w-full"
																	onClick={conversationCreateSubmit}
																>
																	<span>New Conversation</span>
																	<PlusSignIcon />
																</Button>
															</conversationCreateFetcher.Form>
														</SheetFooter>
													) : null}
												</TabsContent>
											</>
										) : null
									}
								</Await>
							</Suspense>
						)}
					</Tabs>
				)}
			</SheetContent>
		</Sheet>
	)
}
