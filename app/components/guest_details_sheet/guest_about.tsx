import {
	CallEnd01Icon,
	EyeIcon,
	Logout01Icon,
	MinusSignIcon,
	PlusSignCircleIcon,
	UserCheck02Icon,
} from '@hugeicons/react'
import {Link, useFetcher} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useEffect, useRef} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {type action as endConversationAction} from '~/routes/api+/conversations+/$id.end'
import {type action as createConversationAction} from '~/routes/api+/conversations+/route'
import {type LoaderReturnType} from '~/routes/api+/guests+/$id'
import {type action as checkInAction} from '~/routes/api+/guests+/check-in'
import {type action as notGoingAction} from '~/routes/api+/guests+/not-going'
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
import {CONVERSATION_CREATE_KEY} from './guest_details_sheet'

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
	const [guestId] = useQueryState('guestId')
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [curentTab, setCurrentTab] = useQueryState('detailsTab')
	const [query] = useQueryState('q')
	const conversationEndFetcher = useFetcher<typeof endConversationAction>()
	const notGoingFetcher = useFetcher<typeof notGoingAction>({
		key: `not-going-guest-${guestId}`,
	})
	const checkInFetcher = useFetcher<typeof checkInAction>({
		key: `check-in-guest-${guestId}`,
	})
	const conversationCreateFetcher = useFetcher<typeof createConversationAction>(
		{
			key: `${CONVERSATION_CREATE_KEY}-${guestId}`,
		},
	)
	const notGoingFormRef = useRef<HTMLFormElement | null>(null)
	const checkInFormRef = useRef<HTMLFormElement | null>(null)
	function checkInSubmit() {
		if (!guest || checkInFetcher.state !== 'idle' || !checkInFormRef.current) {
			return
		}
		checkInFetcher.submit(checkInFormRef.current)
	}

	function notGoingSubmit() {
		if (
			!guest ||
			!eventId ||
			notGoingFetcher.state !== 'idle' ||
			!notGoingFormRef.current
		) {
			return
		}
		notGoingFetcher.submit(notGoingFormRef.current)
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

	useEffect(() => {
		if (
			checkInFetcher.state === 'idle' &&
			checkInFetcher.data?.status === 'success'
		) {
			// TODO workaround to reset fetcher
			checkInFetcher.submit({}, {action: '/api/fetcher/reset', method: 'POST'})
			serialize({guestId: null, tab, detailsTab: curentTab, q: query})
		}
	}, [checkInFetcher, curentTab, guestId, query, tab])

	useEffect(() => {
		if (
			notGoingFetcher.state === 'idle' &&
			notGoingFetcher.data?.status === 'success'
		) {
			// TODO workaround to reset fetcher
			notGoingFetcher.submit({}, {action: '/api/fetcher/reset', method: 'POST'})
			serialize({guestId: null, tab, detailsTab: curentTab, q: query})
		}
	}, [notGoingFetcher, curentTab, query, tab])

	return (
		<>
			<ScrollArea className="w-full h-1/2 flex-grow">
				<div className="flex flex-col gap-y-2">
					<div className="py-5 sm:px-0 sm:py-0">
						<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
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
												<Badge key={contactTag.id}>{contactTag.tag.name}</Badge>
											))}
										</div>
									)}
								</dd>
							</div>
							{contact?.client.customFields.map(customField => (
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
