import {PencilEdit02Icon, PlusSignIcon} from '@hugeicons/react'
import {
	Await,
	Link,
	useFetcher,
	useLoaderData,
	useNavigate,
	useSearchParams,
} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {Suspense, useRef, useState} from 'react'
import {ContactAvatar} from '~/components/contact_avatar'
import {buttonVariants} from '~/components/ui/button'
import {ScrollArea} from '~/components/ui/scroll-area'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import * as QrCode from 'qrcode'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {type action as createConversationAction} from '~/routes/api+/conversations+/route'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests.server'
import {cn} from '~/utils/misc'
import {ContactEdit} from '../../../components/contact_edit'
import {GuestAbout} from '../../../components/guest_details_sheet/guest_about'
import {GuestConversations} from '../../../components/guest_details_sheet/guest_conversations'
import {GuestNotes} from '../../../components/guest_details_sheet/guest_notes'
import {MiniGuestForm} from '../../../components/mini_guest_form'
import {
	type MiniGuestFormType,
	MiniGuestFormForm,
} from '../../../components/mini_guest_form_form'
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '../../../components/ui/tooltip'

export const CONVERSATION_CREATE_KEY = 'conversationCreate'

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
		user,
	} = await requireUser(request)

	const id = params.guestId
	invariantResponse(id, 'Guest ID is required', {status: 404})

	const contactId = (
		await prisma.guest.findUnique({where: {id}, select: {contactId: true}})
	)?.contactId
	invariantResponse(contactId, 'Contact not found', {status: 404})

	const guest = await prisma.guest.findUnique({
		where: {
			id,
			...(user.admin ? {} : {contact: {clientId}}),
		},
		select: {
			id: true,
			eventId: true,
			conversations: {
				select: {
					id: true,
					user: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
					number: true,
					startedAt: true,
					endedAt: true,
					notes: {
						select: {
							id: true,
							createdAt: true,
							updatedAt: true,
							body: true,
							guestConversation: {
								select: {
									id: true,
									number: true,
									user: {
										select: {
											id: true,
											firstName: true,
											lastName: true,
										},
									},
								},
							},
						},
						orderBy: {createdAt: 'desc'},
					},
				},
				orderBy: {startedAt: 'desc'},
			},
			contact: {
				omit: {createdAt: true, updatedAt: true, clientId: true},
				include: {
					client: {
						select: {
							customFields: {
								select: {
									id: true,
									label: true,
									name: true,
									datatype: true,
									defaultData: true,
									contactCustomFields: {
										where: {contactId},
										select: {
											id: true,
											data: true,
											customFieldId: true,
											contactId: true,
										},
									},
								},
							},
						},
					},
					image: {
						select: {
							id: true,
							variants: {
								select: {url: true},
							},
						},
					},
					contactTags: {
						select: {
							id: true,
							tag: {
								select: {
									id: true,
									name: true,
								},
							},
						},
					},
				},
			},
			eventCheckIns: {
				select: {
					id: true,
					checkedInAt: true,
					checkedOutAt: true,
				},
			},
		},
	})
	invariantResponse(guest, 'Guest not found', {status: 404})

	const miniGuestForms = guest
		? await prisma.miniGuestForm.findMany({
				where: {eventId: guest.eventId},
				select: {
					id: true,
					title: true,
				},
			})
		: null

	const checkedIn = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
	)
	const checkedOut = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
	)
	const qrCodeUrl = await QrCode.toDataURL(guest.id)

	const guestListFieldInfos = await getGuestlistFieldInfos(guest.eventId)

	return {
		guest: {
			...guest,
			qrCodeUrl,
			checkedIn,
			checkedOut,
			pending: !checkedIn && !checkedOut,
		},
		contact: guest.contact,
		user,
		userId: user.id,
		eventId: guest.eventId,
		guestListFieldInfos,
		miniGuestForms,
	}
}

export default function GuestPane() {
	const {guest, contact, miniGuestForms, eventId, userId, guestListFieldInfos} =
		useLoaderData<typeof loader>()
	const [open, setOpen] = useState(true)
	const [currentTab, setCurrentTab] = useQueryState('detailsTab')
	const [searchParams] = useSearchParams()
	const editParam = searchParams.get('edit') === 'true'
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [query] = useQueryState('q')
	const navigate = useNavigate()
	const [existingForm, setExistingForm] = useState<MiniGuestFormType | null>(
		null,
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
	const conversationCreateFetcher =
		useFetcher<typeof createConversationAction>()

	const conversations = guest?.conversations ?? []
	const activeConversations =
		conversations.filter(conversation => !conversation.endedAt) ?? []

	const userActiveConversation = activeConversations.find(
		conv => conv.user.id === userId,
	)

	const breakpoint = useBreakpoint()

	const allNotes =
		conversations.map(conversation => conversation.notes).flat() ?? []

	function conversationCreateSubmit() {
		if (
			guest &&
			conversationCreateFetcher.state === 'idle' &&
			conversationCreateFormRef.current
		) {
			conversationCreateFetcher.submit(conversationCreateFormRef.current)
		}
	}

	return (
		<Sheet
			open={open}
			onOpenChange={open => {
				if (!open) {
					setOpen(open)
					navigate(`../${serialize({tab, q: query})}`, {
						preventScrollReset: true,
					})
				}
			}}
		>
			<SheetContent
				className="rounded-t-3xl md:rounded-none height-85 md:fullscreen flex flex-col"
				side={breakpoint.md ? 'right' : 'bottom'}
				forceMount
			>
				{editParam ? (
					<ContactEdit contact={new Promise(res => res(contact))} />
				) : (
					<Tabs
						value={currentTab ?? 'about'}
						onValueChange={setCurrentTab}
						defaultValue="about"
						className="mx-auto flex flex-col w-full h-full grow p-6 overflow-hidden"
					>
						<SheetHeader className="items-center gap-x-2">
							<div className="flex md:flex-col items-center justify-between w-full">
								<div className="flex items-center gap-x-2 md:flex-col">
									<ContactAvatar contact={contact} className="size-12" />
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
													<div className="bg-secondary-100 shrink-0 min-w-5 px-1 h-6 rounded flex items-center justify-center">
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
													<div className="bg-secondary-100 shrink-0 min-w-5 px-1 h-6 rounded flex items-center justify-center">
														{conversations.length}
													</div>
												</span>
											) : null}
										</TabsTrigger>
									))}
									{miniGuestForms && miniGuestForms.length > 0
										? miniGuestForms.map(miniGuestForm => (
												<TabsTrigger
													key={miniGuestForm.id}
													value={miniGuestForm.title}
													data-state={
														currentTab?.split('-')[0] === miniGuestForm.title
															? 'active'
															: 'inactive'
													}
													className="!bg-transparent border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2 min-h-12"
												>
													{miniGuestForm.title}
													<div className="bg-secondary-100 shrink-0 min-w-5 px-1 h-6 rounded flex items-center justify-center">
														<PencilEdit02Icon className="size-4 text-gray-500" />
													</div>
												</TabsTrigger>
											))
										: null}
									<TabsTrigger
										value="new-form"
										className="!bg-transparent border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2 min-h-12"
									>
										<Tooltip>
											<TooltipTrigger
												asChild
												onClick={() => setExistingForm(null)}
											>
												<PlusSignIcon
													className="size-4 text-primary"
													variant="solid"
												/>
											</TooltipTrigger>
											<TooltipContent>Add a form</TooltipContent>
										</Tooltip>
									</TabsTrigger>
								</TabsList>
							</ScrollArea>
						</SheetHeader>

						<TabsContent
							key="about-tab-content"
							value="about"
							className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:grow"
						>
							<GuestAbout
								guest={guest}
								eventId={eventId}
								contact={contact}
								guestListFieldInfos={guestListFieldInfos}
								userActiveConversation={userActiveConversation}
								conversationCreateFormRef={conversationCreateFormRef}
								conversationCreateSubmit={conversationCreateSubmit}
							/>
						</TabsContent>
						<TabsContent
							key="notes-tab-content"
							value="notes"
							className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:grow"
						>
							<GuestNotes
								userActiveConversation={userActiveConversation}
								allNotes={allNotes}
							/>
						</TabsContent>
						<TabsContent
							key="conversations-tab-content"
							value="conversations"
							className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:mt-2 data-[state=active]:grow"
						>
							<GuestConversations
								conversations={conversations}
								activeConversations={activeConversations}
								userId={userId}
								eventId={eventId}
								guest={guest}
								conversationCreateFormRef={conversationCreateFormRef}
								userActiveConversation={userActiveConversation}
								conversationCreateSubmit={conversationCreateSubmit}
							/>
						</TabsContent>
						<Suspense>
							<Await resolve={miniGuestForms}>
								{miniGuestForms =>
									miniGuestForms && miniGuestForms.length > 0
										? miniGuestForms.map(miniGuestForm => (
												<MiniGuestForm
													key={miniGuestForm.id}
													miniGuestFormId={miniGuestForm.id}
													contactId={guest?.contact.id}
													setExistingForm={setExistingForm}
												/>
											))
										: null
								}
							</Await>
						</Suspense>
						<MiniGuestFormForm
							existingForm={existingForm}
							onClose={() => {
								navigate(
									serialize({
										tab,
										q: query,
										detailsTab: existingForm ? existingForm.title : 'about',
									}),
								)
							}}
						/>
					</Tabs>
				)}
			</SheetContent>
		</Sheet>
	)
}
