import {
	CallEnd01Icon,
	EyeIcon,
	Logout01Icon,
	MinusSignIcon,
	PlusSignCircleIcon,
	UserCheck02Icon,
	ViewIcon,
	ViewOffIcon,
} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {
	AuthenticityTokenInput,
	useAuthenticityToken,
} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as endConversationAction} from '~/routes/api+/conversations+/$id.end'
import {type action as createConversationAction} from '~/routes/api+/conversations+/route'
import {
	type action as columnsAction,
	type loader as columnsLoader,
} from '~/routes/api+/events+/$id+/guests+/guestlist_fields'
import {type LoaderReturnType} from '~/routes/api+/guests+/$id'
import {type action as checkInAction} from '~/routes/api+/guests+/check-in'
import {type action as notGoingAction} from '~/routes/api+/guests+/not-going'
import {ContactSchema} from '~/routes/contacts+/import'
import {
	serialize,
	TabsSchema,
	type LoaderReturnType as GuestsLoaderReturnType,
} from '~/routes/events+/$id+/guests'
import {cn, formatDate} from '~/utils/misc'
import {Badge} from '../badge'
import {ConfirmDialog} from '../confirm_dialog'
import {CustomContactPanelData} from '../custom_contact_panel_data'
import {Button} from '../ui/button'
import {ScrollArea} from '../ui/scroll-area'
import {SheetFooter} from '../ui/sheet'
import {Skeleton} from '../ui/skeleton'
import {Tooltip, TooltipContent, TooltipTrigger} from '../ui/tooltip'

interface GuestAboutProps {
	guest: LoaderReturnType['data']['guest'] | undefined
	eventId: string
	contact: NonNullable<Awaited<GuestsLoaderReturnType['contact']>>
	userActiveConversation:
		| Extract<
				LoaderReturnType['data'],
				{status: 'success'}
		  >['guest']['conversations'][number]
		| undefined
	loading: boolean
	conversationCreateFormRef: React.MutableRefObject<HTMLFormElement | null>
	conversationCreateSubmit: () => void
}

export function GuestAbout({
	guest,
	eventId,
	contact,
	loading,
	userActiveConversation,
	conversationCreateFormRef,
	conversationCreateSubmit,
}: GuestAboutProps) {
	const conversationEndFormRef = useRef<HTMLFormElement | null>(null)
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [curentTab, setCurrentTab] = useQueryState('detailsTab')
	const [query] = useQueryState('q')
	const conversationEndFetcher = useAsyncFetcher<typeof endConversationAction>()
	const notGoingFetcher = useAsyncFetcher<typeof notGoingAction>()
	const checkInFetcher = useAsyncFetcher<typeof checkInAction>()
	const conversationCreateFetcher =
		useAsyncFetcher<typeof createConversationAction>()
	const notGoingFormRef = useRef<HTMLFormElement | null>(null)
	const checkInFormRef = useRef<HTMLFormElement | null>(null)
	const getHiddenFieldsFetcher = useAsyncFetcher<typeof columnsLoader>()
	const updateHiddenFieldsFetcher = useAsyncFetcher<typeof columnsAction>()

	const [hiddenFields, setHiddenFields] = useState<string[]>([])
	const customFields = contact?.client.customFields ?? []
	const visibileCustomFields = customFields.filter(
		f => !hiddenFields.includes(f.name),
	)

	const fields = [
		...Object.keys(ContactSchema.shape),
		...customFields.map(f => f.name),
	].filter(f => !['photoUrl', 'channel', 'firstName', 'lastName'].includes(f))

	async function getHiddenFields() {
		if (getHiddenFieldsFetcher.state === 'idle') {
			const data = await getHiddenFieldsFetcher.submit(
				{},
				{action: `/api/events/${eventId}/guests/guestlist_fields`},
			)
			if (data && data.status === 'success') {
				setHiddenFields(data.hiddenFields ?? [])
			}
		}
	}

	async function checkInSubmit() {
		if (guest && checkInFetcher.state === 'idle' && checkInFormRef.current) {
			const data = await checkInFetcher.submit(checkInFormRef.current)
			if (data?.status === 'success') {
				serialize({guestId: null, tab, detailsTab: curentTab, q: query})
			}
		}
	}

	async function notGoingSubmit() {
		if (
			guest &&
			eventId &&
			notGoingFetcher.state === 'idle' &&
			notGoingFormRef.current
		) {
			const data = await notGoingFetcher.submit(notGoingFormRef.current)
			if (data?.status === 'success') {
				serialize({guestId: null, tab, detailsTab: curentTab, q: query})
			}
		}
	}

	function conversationEndSubmit() {
		if (
			!userActiveConversation ||
			conversationEndFetcher.state !== 'idle' ||
			!conversationEndFormRef.current
		) {
			return
		}
		conversationEndFetcher.submit(conversationEndFormRef.current)
	}

	const csrfToken = useAuthenticityToken()
	async function handleFieldToggle(field: string) {
		if (updateHiddenFieldsFetcher.state === 'idle') {
			const data = await updateHiddenFieldsFetcher.submit(
				{field, csrf: csrfToken},
				{
					action: `/api/events/${eventId}/guests/guestlist_fields`,
					method: 'POST',
				},
			)
			if (data && data.status === 'success') {
				setHiddenFields(data.hiddenFields ?? [])
			}
		}
	}

	useEffect(() => {
		getHiddenFields()
	}, [])

	return (
		<>
			<div className="flex items-center justify-end mb-2 -mt-4">
				<DropdownMenu>
					<Tooltip>
						<TooltipTrigger asChild>
							<DropdownMenuTrigger asChild>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="hover:bg-secondary-100 hover:text-primary"
								>
									<ViewIcon className="size-4" />
								</Button>
							</DropdownMenuTrigger>
						</TooltipTrigger>
						<TooltipContent>Change row visibility</TooltipContent>
					</Tooltip>

					<DropdownMenuContent align="end" className="max-h-96 overflow-y-auto">
						<DropdownMenuLabel>Toggle rows</DropdownMenuLabel>
						<DropdownMenuSeparator />
						{fields.map(field => (
							<DropdownMenuItem
								asChild
								key={field}
								className="justify-between w-full gap-3"
								onSelect={e => {
									e.preventDefault()
									handleFieldToggle(field)
								}}
							>
								<button type="button" data-value={field}>
									{capitalCase(field)}
									{hiddenFields.includes(field) ? (
										<ViewOffIcon className="size-4" />
									) : (
										<ViewIcon className="size-4 text-primary" />
									)}
								</button>
							</DropdownMenuItem>
						))}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
			<ScrollArea className="w-full h-1/2 flex-grow">
				<div className="flex flex-col gap-y-2">
					<div className="py-5 sm:px-0 sm:py-0">
						<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
							{!hiddenFields.includes('email') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Email
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
							) : null}
							{!hiddenFields.includes('description') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Bio
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
							) : null}
							{!hiddenFields.includes('phone') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Phone
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										{loading ? (
											<Skeleton className="h-3 grow rounded-full " />
										) : (
											<span>
												{contact.phone ? (
													<Link to={`tel:${contact.phone}`}>
														{parsePhoneNumber(
															contact.phone,
														)?.formatInternational() || contact.phone}
													</Link>
												) : (
													<MinusSignIcon className="text-gray-400" />
												)}
											</span>
										)}
									</dd>
								</div>
							) : null}
							{!hiddenFields.includes('birthdate') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Birthday
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										{loading ? (
											<Skeleton className="h-3 grow rounded-full " />
										) : (
											<span>
												{contact.birthdate ? (
													<time dateTime={contact.birthdate}>
														{formatDate(contact.birthdate)}
													</time>
												) : (
													<MinusSignIcon className="text-gray-400" />
												)}
											</span>
										)}
									</dd>
								</div>
							) : null}
							{!hiddenFields.includes('instagramHandle') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Instagram Handle
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
							) : null}
							{!hiddenFields.includes('contactTags') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Tags
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										{loading ? (
											<Skeleton className="h-3 grow rounded-full " />
										) : contact.contactTags.length === 0 ? (
											<MinusSignIcon className="text-gray-400" />
										) : (
											<div className="flex flex-wrap gap-2">
												{contact.contactTags.map(contactTag => (
													<Badge key={contactTag.id}>
														{contactTag.tag.name}
													</Badge>
												))}
											</div>
										)}
									</dd>
								</div>
							) : null}
							{visibileCustomFields.map(customField => (
								<CustomContactPanelData
									customField={customField}
									loading={loading}
									contactId={contact?.id}
									key={customField.id}
								/>
							))}
						</dl>
					</div>
				</div>
			</ScrollArea>
			<SheetFooter className="pt-2 flex-col gap-y-2">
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
										<input type="hidden" name="eventId" value={eventId} />
										<input type="hidden" name="guestId" value={guest.id} />
										<Button
											type="button"
											disabled={conversationCreateFetcher.state !== 'idle'}
											variant="primary"
											className="w-full"
											onClick={conversationCreateSubmit}
										>
											<span>New Conversation</span>
											<PlusSignCircleIcon className="size-4" variant="solid" />
										</Button>
									</conversationCreateFetcher.Form>
								) : (
									<div className="w-full flex flex-col sm:flex-row sm:items-center gap-2">
										<Button
											type="button"
											variant="primary"
											className="grow flex items-center gap-x-2"
											onClick={() => setCurrentTab('conversations')}
										>
											<span>View Active Conversation</span>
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
								<input name="guestId" value={guest.id} type="hidden" />
								<input name="eventId" value={eventId} type="hidden" />
								{!guest.checkedIn ? (
									<Button
										type="button"
										variant="primary"
										disabled={checkInFetcher.state !== 'idle'}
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
											disabled={checkInFetcher.state !== 'idle'}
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
									<input name="guestId" value={guest.id} type="hidden" />
									<input name="eventId" value={eventId} type="hidden" />
									<ConfirmDialog
										title="Are you sure?"
										description="Marking guest as not going will remove
                                  them from this guest management list."
										variant="destructive"
										onConfirm={notGoingSubmit}
									>
										<Button className="w-full" type="button" variant="default">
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
	)
}
