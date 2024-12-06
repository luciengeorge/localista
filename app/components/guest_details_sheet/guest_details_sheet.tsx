import {PlusSignIcon} from '@hugeicons/react'
import {Await, Link, useFetcher, useNavigate} from '@remix-run/react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {Suspense, useCallback, useEffect, useRef} from 'react'
import {ContactAvatar} from '~/components/contact_avatar'
import {buttonVariants} from '~/components/ui/button'
import {ScrollArea} from '~/components/ui/scroll-area'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {Skeleton} from '~/components/ui/skeleton'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {type action as createConversationAction} from '~/routes/api+/conversations+/route'
import {type loader as guestLoader} from '~/routes/api+/guests+/$id'
import {
	type LoaderReturnType,
	serialize,
	TabsSchema,
} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc'
import {ContactEdit} from '../contact_edit'
import {GuestView} from '../guest_view'
import {GuestViewForm} from '../guest_view_form'
import {Tooltip, TooltipContent, TooltipTrigger} from '../ui/tooltip'
import {GuestAbout} from './guest_about'
import {GuestConversations} from './guest_conversations'
import {GuestNotes} from './guest_notes'

export const CONVERSATION_CREATE_KEY = 'conversationCreate'

export function GuestDetailsSheet({
	userId,
	eventId,
	contact,
	guestViews,
}: {
	userId: string
	eventId: string
	contact: LoaderReturnType['contact']
	guestViews: LoaderReturnType['guestViews']
}) {
	const [currentTab, setCurrentTab] = useQueryState('detailsTab')
	const [guestId] = useQueryState('guestId')
	const [editParam] = useQueryState('edit', parseAsBoolean)
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [query] = useQueryState('q')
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

	const conversationCreateFormRef = useRef<HTMLFormElement | null>(null)
	const conversationCreateFetcher = useFetcher<typeof createConversationAction>(
		{
			key: `${CONVERSATION_CREATE_KEY}-${guestId}`,
		},
	)

	const breakpoint = useBreakpoint()
	const guest =
		fetcher.data?.status === 'success' ? fetcher.data.guest : undefined

	const loading =
		(fetcher.state !== 'idle' && (!fetcher.data || guest?.id !== guestId)) ||
		!contact
	const error = fetcher.data && fetcher.data.status === 'error'

	const conversations = guest?.conversations ?? []
	const activeConversations =
		conversations.filter(conversation => !conversation.endedAt) ?? []

	const userActiveConversation = activeConversations.find(
		conv => conv.user.id === userId,
	)

	const allNotes =
		conversations.map(conversation => conversation.notes).flat() ?? []

	const conversationCreateSubmit = useCallback(
		function () {
			if (
				!guest ||
				conversationCreateFetcher.state !== 'idle' ||
				!conversationCreateFormRef.current
			)
				return
			conversationCreateFetcher.submit(conversationCreateFormRef.current)
		},
		[conversationCreateFetcher, guest],
	)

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
																className="size-16 md:size-32 order-2 md:order-1"
															/>
															<Link
																to={serialize({
																	edit: true,
																	guestId: guest?.id,
																	detailsTab: currentTab,
																	tab,
																	q: query,
																})}
																className={cn(
																	buttonVariants({variant: 'default'}),
																	'order-1 md:order-2',
																)}
															>
																Edit
															</Link>
														</div>
													</div>
													<ScrollArea dir="ltr" className="w-full">
														<TabsList className="bg-transparent flex items-center justify-start flex-nowrap h-auto">
															{tabs.map(tab => (
																<TabsTrigger
																	key={`${tab.value}-tab`}
																	value={tab.value}
																	className="!bg-transparent border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2 min-h-12"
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
															<Suspense>
																<Await resolve={guestViews}>
																	{guestViews =>
																		guestViews && guestViews.length > 0
																			? guestViews.map(guestView => (
																					<TabsTrigger
																						key={guestView.id}
																						value={guestView.name}
																						className="!bg-transparent border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2 min-h-12"
																					>
																						{guestView.name}
																					</TabsTrigger>
																				))
																			: null
																	}
																</Await>
															</Suspense>
															<TabsTrigger
																value="newView"
																className="!bg-transparent border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2 min-h-12"
															>
																<Tooltip>
																	<TooltipTrigger>
																		<PlusSignIcon
																			className="size-4 text-primary"
																			variant="solid"
																		/>
																	</TooltipTrigger>
																	<TooltipContent>Add new view</TooltipContent>
																</Tooltip>
															</TabsTrigger>
														</TabsList>
													</ScrollArea>
												</SheetHeader>

												<TabsContent
													key="about-tab-content"
													value="about"
													className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:h-1/2 data-[state=active]:grow"
												>
													<GuestAbout
														guest={guest}
														eventId={eventId}
														contact={contact}
														loading={loading}
														userActiveConversation={userActiveConversation}
														conversationCreateFormRef={
															conversationCreateFormRef
														}
														conversationCreateSubmit={conversationCreateSubmit}
													/>
												</TabsContent>
												<TabsContent
													key="notes-tab-content"
													value="notes"
													className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:h-1/2 data-[state=active]:grow"
												>
													<GuestNotes
														userActiveConversation={userActiveConversation}
														allNotes={allNotes}
													/>
												</TabsContent>
												<TabsContent
													key="conversations-tab-content"
													value="conversations"
													className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:h-1/2 data-[state=active]:grow"
												>
													<GuestConversations
														conversations={conversations}
														activeConversations={activeConversations}
														userId={userId}
														eventId={eventId}
														guest={guest}
														conversationCreateFormRef={
															conversationCreateFormRef
														}
														userActiveConversation={userActiveConversation}
														conversationCreateSubmit={conversationCreateSubmit}
													/>
												</TabsContent>
												<Suspense>
													<Await resolve={guestViews}>
														{guestViews =>
															guestViews && guestViews.length > 0
																? guestViews.map(guestView => (
																		<TabsContent
																			value={guestView.name}
																			key={guestView.id}
																		>
																			<GuestView
																				guestViewId={guestView.id}
																				contactId={guest?.contact.id}
																			/>
																		</TabsContent>
																	))
																: null
														}
													</Await>
												</Suspense>
												<TabsContent
													key="newView-tab-content"
													value="newView"
													className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:h-1/2 data-[state=active]:grow"
												>
													<GuestViewForm />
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
