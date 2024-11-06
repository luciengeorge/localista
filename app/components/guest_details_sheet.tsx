import {Logout01Icon, MinusSignIcon, UserCheck02Icon} from '@hugeicons/react'
import {Link, useFetcher, useLoaderData} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {Button} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {
	Sheet,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {type action as checkInAction} from '~/routes/api+/guestlist+/check-in'
import {type action as notGoingAction} from '~/routes/api+/guestlist+/not-going'
import {type loader as guestLoader} from '~/routes/api+/guests+/$id'
import {type loader as guestlistLoader} from '~/routes/events+/$id_+/guestlist'
import {cn, formatDate} from '~/utils/misc'
import {ContactAvatar} from './contact_avatar'
import {CustomContactPanelData} from './custom_contact_panel_data'
import {Badge} from './ui/badge'
import {Skeleton} from './ui/skeleton'

export function GuestDetailsSheet() {
	const {event} = useLoaderData<typeof guestlistLoader>()
	const eventId = event.id
	const [guestId, setGuestId] = useQueryState('guestId')
	const fetcher = useFetcher<typeof guestLoader>()

	const [confirmMarkNotGoingOpen, setConfirmMarkNotGoingOpen] = useState(false)

	const checkInFormRef = useRef<HTMLFormElement | null>(null)
	const checkInFetcher = useFetcher<typeof checkInAction>({
		key: `check-in-guest-${guestId}`,
	})

	const notGoingFormRef = useRef<HTMLFormElement | null>(null)
	const notGoingFetcher = useFetcher<typeof notGoingAction>({
		key: `not-going-guest-${guestId}`,
	})
	const breakpoint = useBreakpoint()
	const guest =
		fetcher.data?.status === 'success' ? fetcher.data.guest : undefined
	const contact = guest?.contact
	const loading =
		(fetcher.state !== 'idle' && (!fetcher.data || guest?.id !== guestId)) ||
		!contact
	const error = fetcher.data?.status && fetcher.data.status === 'error'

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
		setConfirmMarkNotGoingOpen(false)
		notGoingFetcher.submit(notGoingFormRef.current)
	}

	useEffect(() => {
		if (!guestId) return
		if (fetcher.state === 'idle' && (!fetcher.data || guest?.id !== guestId)) {
			fetcher.load(`/api/guests/${guestId}`)
		}
	}, [guestId, fetcher, guest?.id, error])

	useEffect(() => {
		if (
			notGoingFetcher.state === 'idle' &&
			notGoingFetcher.data?.status === 'success'
		) {
			// workaround to reset fetcher
			checkInFetcher.submit({}, {action: '/api/fetcher/reset', method: 'POST'})
			setGuestId(null)
		}
	}, [checkInFetcher, notGoingFetcher, setGuestId])

	useEffect(() => {
		if (
			checkInFetcher.state === 'idle' &&
			checkInFetcher.data?.status === 'success'
		) {
			// workaround to reset fetcher
			checkInFetcher.submit({}, {action: '/api/fetcher/reset', method: 'POST'})
			setGuestId(null)
		}
	}, [checkInFetcher, guestId, setGuestId])

	return (
		<Sheet
			open={Boolean(guestId)}
			onOpenChange={open => {
				if (!open) {
					setGuestId(null)
				}
			}}
		>
			<SheetContent
				className="bg-white rounded-t-3xl md:rounded-none flex flex-col p-0"
				side={breakpoint.md ? 'right' : 'bottom'}
				forceMount
			>
				<div className="relative h-[80dvh] md:h-dvh flex-flex-col p-6">
					{error ? (
						<SheetHeader>
							<SheetTitle>
								Error loading guest details. Please try again.
							</SheetTitle>
						</SheetHeader>
					) : (
						<>
							<SheetHeader className="flex items-center gap-x-2">
								{loading ? (
									<Skeleton className="size-12 rounded-full" />
								) : (
									<ContactAvatar contact={contact} className="size-12" />
								)}
								<SheetTitle>
									{loading ? (
										<Skeleton className="w-full h-9" />
									) : (
										`${contact.firstName} ${contact.lastName}`
									)}
								</SheetTitle>
							</SheetHeader>
							<div className="mt-4 mx-auto h-full overflow-scroll">
								<h3 className="text-sm font-thin">About this contact</h3>
								<div className="flex flex-col gap-y-2 mt-2">
									<div className="py-5 sm:px-0 sm:py-0">
										<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
											<div className="sm:flex sm:px-6 sm:py-5 items-center">
												<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
													Email
												</dt>
												<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
													{loading ? (
														<Skeleton className="h-3 grow rounded-full animate-pulse" />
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
															<Skeleton className="h-3 grow rounded-full animate-pulse" />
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
														<Skeleton className="h-3 grow rounded-full animate-pulse" />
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
												<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
													{loading ? (
														<Skeleton className="h-3 grow rounded-full animate-pulse" />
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
												<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
													{loading ? (
														<Skeleton className="h-3 grow rounded-full animate-pulse" />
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
														<Skeleton className="h-3 grow rounded-full animate-pulse" />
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

									{guest ? (
										<SheetFooter
											className={cn(
												'grid gap-2 items-center mt-4 absolute bottom-0 left-0 w-full p-6 bg-white',
												!guest.checkedIn && !guest.checkedOut
													? 'grid-cols-2'
													: 'grid-cols-1',
											)}
										>
											<checkInFetcher.Form
												ref={checkInFormRef}
												action="/api/guestlist/check-in"
												method="POST"
											>
												<AuthenticityTokenInput />
												<HoneypotInputs />
												<input name="guestId" value={guest.id} type="hidden" />
												<input name="eventId" value={eventId} type="hidden" />
												{!guest.checkedIn ? (
													<Button
														type="submit"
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
													<Button
														type="submit"
														variant="primary"
														disabled={checkInFetcher.state !== 'idle'}
														onClick={checkInSubmit}
														className="flex items-center gap-x-2 w-full"
													>
														<span>Check Out</span>
														<Logout01Icon className="w-4 h-auto aspect-square" />
													</Button>
												)}
											</checkInFetcher.Form>
											{!guest.checkedIn && !guest.checkedOut ? (
												<>
													<Button
														type="button"
														variant="default"
														onClick={() => setConfirmMarkNotGoingOpen(true)}
													>
														Mark as not going
													</Button>
													<Dialog
														open={confirmMarkNotGoingOpen}
														onOpenChange={setConfirmMarkNotGoingOpen}
													>
														<DialogContent forceMount>
															<DialogHeader>
																<DialogTitle>Are you sure?</DialogTitle>
																<DialogDescription>
																	Marking guest as not going will remove them
																	from this guest management list
																</DialogDescription>
																<div className="flex items-center gap-x-2 w-fit mx-auto mt-4">
																	<notGoingFetcher.Form
																		ref={notGoingFormRef}
																		action="/api/guestlist/not-going"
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
																		<div className="flex items-center gap-2">
																			<Button
																				type="submit"
																				disabled={
																					notGoingFetcher.state !== 'idle'
																				}
																				variant="destructive"
																				onClick={notGoingSubmit}
																			>
																				Confirm
																			</Button>
																			<Button
																				type="button"
																				variant="default"
																				onClick={() =>
																					setConfirmMarkNotGoingOpen(false)
																				}
																			>
																				Cancel
																			</Button>
																		</div>
																	</notGoingFetcher.Form>
																</div>
															</DialogHeader>
														</DialogContent>
													</Dialog>
												</>
											) : null}
										</SheetFooter>
									) : null}
								</div>
							</div>
						</>
					)}
				</div>
			</SheetContent>
		</Sheet>
	)
}
