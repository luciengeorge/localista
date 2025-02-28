import {
	Cancel01Icon,
	Logout01Icon,
	MinusSignIcon,
	Tick02Icon,
	UserCheck02Icon,
} from '@hugeicons/react'
import {EventType} from '@prisma/client'
import {Link} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useRef} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {Badge} from '~/components/badge'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {CustomContactPanelData} from '~/components/custom_contact_panel_data'
import {Button} from '~/components/ui/button'
import {ScrollArea} from '~/components/ui/scroll-area'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as createConversationAction} from '~/routes/api+/conversations+/route'
import {type LoaderReturnType} from '~/routes/api+/guests+/$id+/route'
import {type action as checkInAction} from '~/routes/api+/guests+/check-in'
import {type action as notGoingAction} from '~/routes/api+/guests+/not-going'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
import {type LoaderReturnType as GuestLoaderReturnType} from '~/routes/events+/$id+/guests+/$guestId+'
import {type getGuestlistFieldInfos} from '~/utils/guests.server'
import {cn, formatDate} from '~/utils/misc'
import {ResponsiveSheetFooter} from '../ui/responsive-sheet'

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

export function GuestAbout({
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
			<ScrollArea className="w-full flex-grow bg-accent border rounded-md px-2">
				<div className="flex flex-col gap-y-2">
					<div className="py-5 sm:px-0 sm:py-0">
						<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
							{eventType === EventType.OWNED ? (
								<>
									{showTermsConsent ? (
										<div className="sm:flex sm:px-6 sm:py-5 items-center">
											<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
												Consented to T&C's
											</dt>
											<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
												{guest?.consentedToTermsAt ? (
													<Tick02Icon className="size-5 text-green-600" />
												) : (
													<Cancel01Icon className="size-5 text-destructive" />
												)}
												<span className="sr-only">
													{guest?.consentedToTermsAt ? 'Yes' : 'No'}
												</span>
											</dd>
										</div>
									) : null}

									{showMarketingConsent ? (
										<div className="sm:flex sm:px-6 sm:py-5 items-center">
											<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
												Consented to Marketing Agreement
											</dt>
											<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
												{guest?.consentedToMarketingAt ? (
													<Tick02Icon className="size-5 text-green-600" />
												) : (
													<Cancel01Icon className="size-5 text-destructive" />
												)}
												<span className="sr-only">
													{guest?.consentedToMarketingAt ? 'Yes' : 'No'}
												</span>
											</dd>
										</div>
									) : null}
								</>
							) : null}

							{/* <div className="sm:flex sm:px-6 sm:py-5 items-center">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Lead Score
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
									<RatingInput
										value={guest?.rating?.toString() ?? undefined}
										viewOnly
									/>
								</dd>
							</div> */}

							{isFieldVisible('email') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Email
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										<Link
											to={`mailto:${contact.email}`}
											className="text-sm text-gray-500"
										>
											<span>
												{contact.email ? (
													contact.email
												) : (
													<MinusSignIcon className="text-gray-400" />
												)}
											</span>
										</Link>
									</dd>
								</div>
							) : null}
							{isFieldVisible('phone') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Phone
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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

							<div className="sm:flex sm:px-6 sm:py-5 items-center">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Contact Owner
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Bio
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										<p>
											{contact.description || (
												<MinusSignIcon className="text-gray-400" />
											)}
										</p>
									</dd>
								</div>
							) : null}
							{isFieldVisible('birthdate') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Birthday
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Instagram Handle
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										<span>
											{contact.instagramHandle || (
												<MinusSignIcon className="text-gray-400" />
											)}
										</span>
									</dd>
								</div>
							) : null}
							{isFieldVisible('contactTags') ? (
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Tags
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										{contact.contactTags.length === 0 ? (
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
									contactId={contact?.id}
									contactCustomFields={contact?.contactCustomFields}
									key={customField.id}
								/>
							))}
						</dl>
					</div>
				</div>
			</ScrollArea>
			{!hideControls ? (
				<ResponsiveSheetFooter className="px-0 pb-0 flex-col gap-y-2 pt-3">
					{guest ? (
						<div className="w-full flex flex-col sm:flex-row sm:items-center gap-2">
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
												variant="default"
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
