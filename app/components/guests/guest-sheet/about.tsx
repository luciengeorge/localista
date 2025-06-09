import {ConfirmDialog} from '@/components/confirm_dialog'
import {CustomContactPanelData} from '@/components/custom_contact_panel_data'
import TickMarkIcon from '@/components/icons/tick-mark-icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {ScrollArea} from '@/components/ui/scroll-area'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {type action as createConversationAction} from '@/routes/api+/conversations+/route'
import {type LoaderReturnType} from '@/routes/api+/guests+/$id+/route'
import {type action as checkInAction} from '@/routes/api+/guests+/check-in'
import {type action as notGoingAction} from '@/routes/api+/guests+/not-going'
import {serialize, TabsSchema} from '@/routes/events+/$id+/guests'
import {type LoaderReturnType as GuestLoaderReturnType} from '@/routes/events+/$id+/guests+/$guestId+'
import {formatDate} from '@/utils/date-time/date-time'
import {type getGuestlistFieldInfos} from '@/utils/guests/guests.server'
import {cn} from '@/utils/misc/misc'
import {removeProtocolFromLink} from '@/utils/web-http/web'
import {Logout01Icon, MinusSignIcon, UserCheck02Icon} from '@hugeicons/react'
import {EventType} from '@prisma/client'
import {useQueryState} from 'nuqs'
import {useRef} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {Link} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {ResponsiveSheetFooter} from '../../ui/responsive-sheet'

interface GuestAboutProps {
	guest: LoaderReturnType['data']['guest'] | undefined
	customFields: GuestLoaderReturnType['customFields']
	eventId: string
	eventType: EventType
	contact: NonNullable<Awaited<GuestLoaderReturnType['contact']>>
	guestListFieldInfos: Awaited<ReturnType<typeof getGuestlistFieldInfos>>
	hideControls?: boolean
	showTermsConsent?: boolean
	showMarketingConsent?: boolean
}

export function GuestSheetAbout({
	guest,
	customFields,
	eventId,
	eventType,
	contact,
	guestListFieldInfos,
	hideControls,
	showTermsConsent,
	showMarketingConsent,
}: GuestAboutProps) {
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [curentTab] = useQueryState('detailsTab')
	const [query] = useQueryState('q')
	const notGoingFetcher = useAsyncFetcher<typeof notGoingAction>()
	const checkInFetcher = useAsyncFetcher<typeof checkInAction>()
	useAsyncFetcher<typeof createConversationAction>()
	const notGoingFormRef = useRef<HTMLFormElement | null>(null)
	const checkInFormRef = useRef<HTMLFormElement | null>(null)

	const visibileCustomFields = customFields.filter(f =>
		guestListFieldInfos.find(
			fInfo => fInfo.name === f.name && fInfo.custom && !fInfo.hidden,
		),
	)

	function isFieldVisible(fieldName: string) {
		return !(
			guestListFieldInfos.find(f => f.name === fieldName)?.hidden ?? false
		)
	}
	async function checkInSubmit() {
		if (guest && checkInFetcher.state === 'idle' && checkInFormRef.current) {
			await checkInFetcher.submit(checkInFormRef.current)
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
				serialize({tab, detailsTab: curentTab, q: query})
			}
		}
	}

	return (
		<>
			<ScrollArea className="w-full grow rounded-md border bg-accent px-2">
				<div className="flex flex-col gap-y-2">
					<dl className="divide-y divide-gray-200">
						{eventType === EventType.OWNED ? (
							<>
								{showTermsConsent ? (
									<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
										<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
											Consented to T&C's
										</dt>
										<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
											{guest?.consentedToTermsAt ? (
												<TickMarkIcon className="size-5 text-green-600" />
											) : (
												<XMarkIcon className="size-5 text-destructive" />
											)}
											<span className="sr-only">
												{guest?.consentedToTermsAt ? 'Yes' : 'No'}
											</span>
										</dd>
									</div>
								) : null}

								{showMarketingConsent ? (
									<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
										<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
											Consented to Marketing Agreement
										</dt>
										<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
											{guest?.consentedToMarketingAt ? (
												<TickMarkIcon className="size-5 text-green-600" />
											) : (
												<XMarkIcon className="size-5 text-destructive" />
											)}
											<span className="sr-only">
												{guest?.consentedToMarketingAt ? 'Yes' : 'No'}
											</span>
										</dd>
									</div>
								) : null}
							</>
						) : null}

						{isFieldVisible('email') ? (
							<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
								<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
									Email
								</dt>
								<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									{contact.email ? (
										<Link
											to={`mailto:${contact.email}`}
											className="text-sm text-gray-500"
										>
											<span>{contact.email}</span>
										</Link>
									) : (
										<MinusSignIcon className="text-gray-400" />
									)}
								</dd>
							</div>
						) : null}
						{isFieldVisible('phone') ? (
							<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
								<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
									Phone
								</dt>
								<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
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
								</dd>
							</div>
						) : null}

						{isFieldVisible('companyName') ? (
							<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
								<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
									Company
								</dt>
								<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<p>
										{contact.company?.name || (
											<MinusSignIcon className="text-gray-400" />
										)}
									</p>
								</dd>
							</div>
						) : null}

						{isFieldVisible('companyPosition') ? (
							<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
								<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
									Role
								</dt>
								<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<p>
										{contact.companyPosition || (
											<MinusSignIcon className="text-gray-400" />
										)}
									</p>
								</dd>
							</div>
						) : null}

						{isFieldVisible('linkedinProfileUrl') ? (
							<div className="flex w-full flex-col px-2 py-2 sm:flex-row sm:items-center sm:px-6 sm:py-5">
								<dt className="shrink-0 text-sm sm:w-40 lg:w-48">
									LinkedIn Profile URL
								</dt>
								<dd className="mt-1 flex w-full items-center text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 sm:justify-end">
									{contact.linkedinProfileUrl ? (
										<Link
											to={contact.linkedinProfileUrl}
											target="_blank"
											rel="noopener noreferrer"
											className="text-sm text-gray-500"
										>
											<span className="w-full overflow-hidden text-ellipsis whitespace-nowrap">
												{removeProtocolFromLink(contact.linkedinProfileUrl)}
											</span>
										</Link>
									) : (
										<MinusSignIcon className="text-gray-400" />
									)}
								</dd>
							</div>
						) : null}

						<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
							<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
								Contact Owner
							</dt>
							<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
								<p>
									{contact.owner ? (
										`${contact.owner.firstName} ${contact.owner.lastName}`
									) : (
										<MinusSignIcon className="text-gray-400" />
									)}
								</p>
							</dd>
						</div>

						{isFieldVisible('description') ? (
							<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
								<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
									Bio
								</dt>
								<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<p>
										{contact.description || (
											<MinusSignIcon className="text-gray-400" />
										)}
									</p>
								</dd>
							</div>
						) : null}
						{isFieldVisible('birthdate') ? (
							<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
								<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
									Birthday
								</dt>
								<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<span>
										{contact.birthdate ? (
											<time dateTime={contact.birthdate}>
												{formatDate(contact.birthdate)}
											</time>
										) : (
											<MinusSignIcon className="text-gray-400" />
										)}
									</span>
								</dd>
							</div>
						) : null}
						{isFieldVisible('instagramHandle') ? (
							<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
								<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
									Instagram Handle
								</dt>
								<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<span>
										{contact.instagramHandle || (
											<MinusSignIcon className="text-gray-400" />
										)}
									</span>
								</dd>
							</div>
						) : null}
						{isFieldVisible('contactTags') ? (
							<div className="flex w-full items-center px-2 py-2 sm:px-6 sm:py-5">
								<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48">
									Tags
								</dt>
								<dd className="mt-1 flex w-full items-center justify-end text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									{contact.contactTags.length === 0 ? (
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
						) : null}
						{visibileCustomFields.map(customField => (
							<CustomContactPanelData
								customField={customField}
								contactId={contact?.id}
								contactCustomFields={contact?.contactCustomFields}
								key={customField.id}
							/>
						))}
					</dl>
				</div>
			</ScrollArea>
			{!hideControls && eventType === EventType.OWNED ? (
				<ResponsiveSheetFooter className="flex-col gap-y-2 px-0 pb-0 pt-3">
					{guest ? (
						<div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
							<div
								className={cn(
									'!ml-0 grid w-full items-center gap-2',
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
											className="flex w-full items-center justify-center gap-x-2"
										>
											<span>
												Check In
												{guest.checkedOut ? ' Again' : ''}
											</span>
											<UserCheck02Icon className="aspect-square h-auto w-4" />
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
												variant="default"
												disabled={checkInFetcher.state !== 'idle'}
												className="flex w-full items-center gap-x-2"
											>
												<span>Check Out</span>
												<Logout01Icon className="aspect-square h-auto w-4" />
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
						</div>
					) : null}
				</ResponsiveSheetFooter>
			) : null}
		</>
	)
}
