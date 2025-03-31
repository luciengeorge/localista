import {
	AlertCircleIcon,
	Calendar03Icon,
	Cancel01Icon,
	CorporateIcon,
	DocumentValidationIcon,
	PencilEdit02Icon,
	Tick02Icon,
	UserGroupIcon,
	Video02Icon,
} from '@hugeicons/react'
import {ContactLeadType, EventType, ReviewStatus} from '@prisma/client'
// import {ReviewStatus} from '@prisma/client'
import {Await, useNavigate, useNavigation} from '@remix-run/react'
import {motion} from 'motion/react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {Suspense, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {ContactAvatar} from '~/components/contacts/contact-avatar'
import {GuestSheetAbout} from '~/components/guests/guest-sheet/about'
import {MiniGuestForm} from '~/components/guests/guest-sheet/mini-form/mini-guest-form'
import {
	type MiniGuestFormType,
	MiniGuestFormForm,
} from '~/components/guests/guest-sheet/mini-form/mini-guest-form-form'
import {GuestSheetNotes} from '~/components/guests/guest-sheet/notes'
import {CalendarIcon} from '~/components/icons/calendar-icon'
import {ChecklistIcon} from '~/components/icons/checklist-icon'
import {CloudIcon} from '~/components/icons/cloud-icon'
import {FlameIcon} from '~/components/icons/flame-icon'
import {MicrophoneIcon} from '~/components/icons/microphone-icon'
import {ReviewRegistrationForm} from '~/components/review-registration-form'
import {Button} from '~/components/ui/button'
import {Link} from '~/components/ui/link'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '~/components/ui/responsive-sheet'
import {TabsLink} from '~/components/ui/tabs'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as ChangeLeadTypeAction} from '~/routes/api+/guests+/$id+/change-lead-type'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc/misc'

import {ExternalLinkIcon} from 'lucide-react'
import {EmptyState} from '~/components/empty-state'
import {UserCrownIcon} from '~/components/icons/user_crown_icon'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from '~/components/ui/hybrid-tooltip'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'

import {type LoaderReturnType} from '~/routes/events+/$id+/guests+/$guestId+/index'

interface GuestSheetInnerProps {
	loaderData: Pick<
		LoaderReturnType,
		| 'guest'
		| 'event'
		| 'contact'
		| 'miniGuestForms'
		| 'eventId'
		| 'guestListFieldInfos'
		| 'customFields'
		| 'user'
	> & {
		registrationForm?: LoaderReturnType['registrationForm']
		contactRegFormCustomFields?: LoaderReturnType['contactRegFormCustomFields']
		connection?: LoaderReturnType['connection']
		meetingLinks?: LoaderReturnType['meetingLinks']
	}
	workshopsMode?: boolean
}

export function GuestSheetInner({
	loaderData,
	workshopsMode,
}: GuestSheetInnerProps) {
	const {
		guest,
		user,
		event,
		contact,
		registrationForm,
		contactRegFormCustomFields,
		miniGuestForms,
		eventId,
		guestListFieldInfos,
		customFields,
		connection,
		meetingLinks,
	} = loaderData
	const isMobile = useIsMobile()
	const [detailsTab, setDetailsTab] = useQueryState('detailsTab', {
		defaultValue: 'about',
	})
	const [currentTab] = useQueryState('tab', {
		defaultValue: TabsSchema.Values.invited,
	})
	const [query] = useQueryState('q')
	const [showAllLeads] = useQueryState(
		'showAllLeads',
		parseAsBoolean.withDefault(false),
	)
	const navigate = useNavigate()
	const navigation = useNavigation()
	const [selectedMeetingLink, setSelectedMeetingLink] = useState<
		string | undefined
	>(meetingLinks?.[0]?.link)
	const selectedMeeting = meetingLinks?.find(
		meeting => meeting.link === selectedMeetingLink,
	)

	const tabs = [
		{
			value: 'about',
			label: 'About this contact',
		},
		...(!workshopsMode
			? [
					{
						value: 'notes',
						label: 'Notes',
					},
				]
			: []),
	]
	const [existingForm, setExistingForm] = useState<MiniGuestFormType | null>(
		null,
	)

	const csrf = useAuthenticityToken()
	const updateLeadTypeFetcher = useAsyncFetcher<typeof ChangeLeadTypeAction>()
	async function updateLeadType(leadType: ContactLeadType) {
		await updateLeadTypeFetcher.submit(
			{
				leadType,
				csrf,
			},
			{method: 'POST', action: `/api/guests/${guest.id}/change-lead-type`},
		)
	}

	const collapseHeader = isMobile && detailsTab && detailsTab !== 'about'

	const guestContactLeadType = guest.contact.leadType

	return (
		<>
			<ResponsiveSheetHeader className="relative items-center gap-x-2 mt-4 !px-0">
				{guestContactLeadType ? (
					<HybridTooltip>
						<HybridTooltipTrigger asChild>
							<div className="absolute top-4 left-1 flex flex-col justify-end border rounded-md size-8">
								{guestContactLeadType === ContactLeadType.HOT ? (
									<FlameIcon className="absolute-center shrink-0 h-full" />
								) : (
									<CloudIcon className="absolute-center shrink-0 h-full" />
								)}
							</div>
						</HybridTooltipTrigger>
						<HybridTooltipContent>
							{guestContactLeadType === ContactLeadType.HOT ? 'Hot' : 'Cold'}{' '}
							Lead
						</HybridTooltipContent>
					</HybridTooltip>
				) : null}
				<div className="flex md:flex-col items-center gap-x-2 justify-between w-full">
					<div
						className={cn(
							'mx-auto flex gap-2',
							collapseHeader
								? 'flex-row items-center'
								: 'flex-col items-center',
						)}
					>
						<ContactAvatar
							contact={contact}
							className={cn(
								'border rounded-2xl sm:rounded-3xl transition-[width,height] size-[50px] sm:size-[100px]',
							)}
							fallbackClassName="text-2xl sm:text-3xl"
						/>
						<div>
							<div
								className={cn(
									'flex items-center gap-x-3',
									collapseHeader ? 'justify-start' : 'justify-center',
								)}
							>
								<ResponsiveSheetTitle className="font-medium font-heading text-xl sm:text-2xl">
									{`${contact.firstName} ${contact.lastName}`}
								</ResponsiveSheetTitle>
								{!collapseHeader ? (
									<Link
										to={`./edit${serialize({
											detailsTab: detailsTab,
											tab: currentTab,
											q: query,
											showAllLeads,
										})}`}
										variant="default"
										disabled={navigation.state !== 'idle'}
										size="icon"
									>
										<span className="sr-only">Edit guest contact</span>
										<PencilEdit02Icon className="size-4" />
									</Link>
								) : null}
							</div>
							<div
								className={cn(
									'flex flex-col gap-y-1',
									collapseHeader ? 'items-start' : 'items-center',
								)}
							>
								{contact.company?.name ? (
									<p
										className={cn(
											'flex items-center gap-x-2 text-lg text-foreground font-medium',
											collapseHeader
												? 'text-start text-sm max-w-[250px]'
												: 'text-lg',
										)}
									>
										{contact.company?.logoUrl ? (
											<img
												src={contact.company?.logoUrl}
												alt={contact.company?.name}
												className={cn(
													'rounded-lg',
													collapseHeader ? 'size-4' : 'size-6',
												)}
											/>
										) : (
											<CorporateIcon
												className={cn(collapseHeader ? 'size-4' : 'size-6')}
												strokeWidth={2}
											/>
										)}

										<span className="text-inherit">
											{contact.company?.websiteUrl ? (
												<Link
													to={contact.company?.websiteUrl}
													target="_blank"
													rel="noopener noreferrer"
												>
													{contact.company?.name}
												</Link>
											) : contact.company?.linkedinUrl ? (
												<Link
													to={contact.company?.linkedinUrl}
													target="_blank"
													rel="noopener noreferrer"
												>
													{contact.company?.name}
												</Link>
											) : (
												contact.company?.name
											)}
											{contact.company?.size ? (
												<span className="ml-2 text-muted-foreground">
													({contact.company?.size})
												</span>
											) : null}
										</span>
									</p>
								) : null}
								<p
									className={cn(
										'text-muted-foreground',
										collapseHeader
											? 'text-start text-xs max-w-[200px]'
											: 'text-center',
									)}
								>
									{contact.companyPosition}
								</p>
							</div>
						</div>
					</div>
				</div>
				{!guestContactLeadType &&
				!workshopsMode &&
				(!detailsTab || detailsTab === 'about') ? (
					<div>
						<div className="flex justify-center items-center gap-x-4 mt-2">
							<Button
								type="button"
								disabled={updateLeadTypeFetcher.state !== 'idle'}
								variant="primary"
								size={isMobile ? 'icon-lg' : 'icon-xl'}
								className="relative flex flex-col justify-end border border-foreground"
								onClick={() => updateLeadType(ContactLeadType.HOT)}
							>
								<FlameIcon
									className={cn(
										'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] shrink-0',
										isMobile ? 'size-6' : 'size-8',
									)}
								/>
								<span className="text-xxs">Hot Lead</span>
							</Button>
							<Button
								type="button"
								disabled={updateLeadTypeFetcher.state !== 'idle'}
								variant="destructive"
								size={isMobile ? 'icon-lg' : 'icon-xl'}
								className="relative flex flex-col justify-end border border-foreground"
								onClick={() => updateLeadType(ContactLeadType.COLD)}
							>
								<CloudIcon
									className={cn(
										'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] shrink-0',
										isMobile ? 'size-8' : 'size-10',
									)}
								/>
								<span className="text-xxs">Cold Lead</span>
							</Button>
						</div>
					</div>
				) : null}
				{!isMobile ? (
					<nav className="flex gap-x-8 grow items-center relative overflow-x-auto">
						{tabs.map(tab => (
							<TabsLink
								key={tab.value}
								to={`?${serialize({detailsTab: tab.value, tab: currentTab, showAllLeads, q: query})}`}
								prefetch="intent"
								active={
									tab.value === detailsTab ||
									(!detailsTab && tab.value === 'about')
								}
							>
								{tab.label}
							</TabsLink>
						))}

						{!workshopsMode ? (
							<>
								{miniGuestForms && miniGuestForms.length > 0
									? miniGuestForms.map(miniGuestForm => (
											<TabsLink
												key={miniGuestForm.id}
												to={`?${serialize({
													detailsTab: miniGuestForm.title,
													tab: currentTab,
													showAllLeads,
													q: query,
												})}`}
												active={
													detailsTab?.split('-')[0] === miniGuestForm.title
												}
											>
												{miniGuestForm.title}
												<div className="bg-secondary-100 shrink-0 min-w-5 px-1 h-6 rounded flex items-center justify-center">
													<DocumentValidationIcon className="size-4 text-gray-500" />
												</div>
											</TabsLink>
										))
									: null}
								{event.type === EventType.THIRD_PARTY && connection?.id ? (
									<TabsLink
										to={`?${serialize({
											detailsTab: 'bookedMeetings',
											tab: currentTab,
											showAllLeads,
											q: query,
										})}`}
										active={detailsTab === 'bookedMeetings'}
									>
										Meetings
									</TabsLink>
								) : null}
								{event.waitlistEnabledAt ? (
									<TabsLink
										to={`?${serialize({
											detailsTab: 'registration-review',
											tab: currentTab,
											showAllLeads,
											q: query,
										})}`}
										active={detailsTab === 'registration-review'}
									>
										<span>Registration</span>
										<div className="bg-secondary-100 shrink-0 min-w-5 px-1 h-6 rounded flex items-center justify-center">
											{guest.reviewStatus === ReviewStatus.PENDING ? (
												<AlertCircleIcon className="size-4 text-warning" />
											) : guest.reviewStatus === ReviewStatus.APPROVED ? (
												<Tick02Icon className="size-4 text-success" />
											) : (
												<Cancel01Icon className="size-4 text-destructive" />
											)}
										</div>
									</TabsLink>
								) : null}
							</>
						) : null}
					</nav>
				) : !workshopsMode ? (
					<div className="flex items-center justify-center gap-x-3 mt-2">
						<Button
							type="button"
							variant="default"
							size="icon-lg"
							onClick={() => setDetailsTab('about')}
							className={cn(
								'relative rounded-full flex flex-col justify-end bg-secondary-100 border',
								!detailsTab || detailsTab === 'about'
									? 'border-black'
									: 'border-transparent hover:border-black',
							)}
						>
							<UserCrownIcon className="[&>path]:fill-[#adadad] [&>path]:stroke-[5px] [&>path]:stroke-black absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-6 !shrink-0" />
							<span className="text-xxs">About</span>
						</Button>
						<Button
							type="button"
							variant="default"
							size="icon-lg"
							onClick={() => setDetailsTab('notes')}
							className={cn(
								'relative rounded-full flex flex-col justify-end bg-secondary-100 border',
								detailsTab === 'notes'
									? 'border-black'
									: 'border-transparent hover:border-black',
							)}
						>
							<MicrophoneIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
							<span className="text-xxs">Notes</span>
						</Button>
						{miniGuestForms?.[0] ? (
							<Button
								type="button"
								variant="default"
								size="icon-lg"
								onClick={() => setDetailsTab(miniGuestForms[0].title)}
								className={cn(
									'relative rounded-full flex flex-col justify-end bg-secondary-100 border',
									detailsTab?.split('-')[0] === miniGuestForms[0].title
										? 'border-black'
										: 'border-transparent hover:border-black',
								)}
							>
								<ChecklistIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
								<span className="text-xxs">Form</span>
							</Button>
						) : null}
						{event.type === EventType.THIRD_PARTY && connection?.id ? (
							<Button
								type="button"
								variant="default"
								size="icon-lg"
								onClick={() => setDetailsTab('bookedMeetings')}
								className={cn(
									'relative rounded-full flex flex-col justify-end bg-secondary-100 border',
									detailsTab === 'bookedMeetings'
										? 'border-black'
										: 'border-transparent hover:border-black',
								)}
							>
								<CalendarIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
								<span className="text-xxs">Meetings</span>
							</Button>
						) : null}
						{event.waitlistEnabledAt ? (
							<Button
								type="button"
								variant="default"
								size="icon-lg"
								onClick={() => setDetailsTab('registration-review')}
								className={cn(
									'relative rounded-full flex flex-col justify-end bg-secondary-100 border',
									detailsTab === 'registration-review'
										? 'border-black'
										: 'border-transparent hover:border-black',
								)}
							>
								{guest.reviewStatus === ReviewStatus.PENDING ? (
									<AlertCircleIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-6 !shrink-0" />
								) : guest.reviewStatus === ReviewStatus.APPROVED ? (
									<Tick02Icon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-6 !shrink-0" />
								) : (
									<Cancel01Icon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-6 !shrink-0" />
								)}
								<span className="text-xxs">Review</span>
							</Button>
						) : null}
					</div>
				) : null}
			</ResponsiveSheetHeader>

			{detailsTab === 'about' ? (
				<motion.div
					initial={{opacity: 0}}
					animate={{opacity: !detailsTab || detailsTab === 'about' ? 1 : 0}}
					transition={{duration: 0.1, ease: 'easeInOut'}}
					className="flex flex-col outline-none mt-0 h-1/2 flex-grow"
				>
					<GuestSheetAbout
						guest={guest}
						eventId={eventId}
						eventType={event.type}
						contact={contact}
						guestListFieldInfos={guestListFieldInfos}
						showTermsConsent={!!registrationForm?.termsConsentUrl}
						showMarketingConsent={!!registrationForm?.marketingConsentUrl}
						customFields={customFields}
					/>
				</motion.div>
			) : !workshopsMode ? (
				<>
					{detailsTab === 'notes' ? (
						<motion.div
							initial={{opacity: 0}}
							animate={{opacity: 1}}
							transition={{duration: 0.1, ease: 'easeInOut'}}
							className="flex flex-col outline-none mt-0 h-1/2 flex-grow"
						>
							<GuestSheetNotes guest={guest} isAdmin={user.admin} />
						</motion.div>
					) : detailsTab === 'registration-review' &&
					  event.waitlistEnabledAt &&
					  registrationForm &&
					  contactRegFormCustomFields ? (
						<motion.div
							initial={{opacity: 0}}
							animate={{opacity: 1}}
							transition={{duration: 0.1, ease: 'easeInOut'}}
							className="flex flex-col outline-none mt-0 h-1/2 flex-grow"
						>
							<ReviewRegistrationForm
								registrationForm={registrationForm}
								contactRegFormCustomFields={contactRegFormCustomFields}
								contact={contact}
								guest={guest}
							/>
						</motion.div>
					) : detailsTab === 'bookedMeetings' ? (
						<motion.div
							initial={{opacity: 0}}
							animate={{opacity: 1}}
							transition={{duration: 0.1, ease: 'easeInOut'}}
							className={cn(
								'flex flex-col justify-between outline-none mt-0 grow',
							)}
						>
							{meetingLinks?.length === 0 ? (
								<div className="flex flex-col justify-start items-center h-full">
									<EmptyState
										title="No meeting calendars"
										description="You haven't set any meeting calendars for this event"
										icons={[Calendar03Icon, Video02Icon, UserGroupIcon]}
										action={{
											label: 'Add meeting calendar',
											to: `/settings/integrations`,
											type: 'link',
										}}
									/>
								</div>
							) : (
								<div className="flex flex-col justify-start items-start h-full">
									{meetingLinks?.length && meetingLinks.length > 1 ? (
										<Select
											value={selectedMeetingLink}
											onValueChange={setSelectedMeetingLink}
										>
											<SelectTrigger>
												<SelectValue placeholder="Select a meeting">
													{selectedMeeting?.name}
												</SelectValue>
											</SelectTrigger>
											<SelectContent>
												{meetingLinks.map(meetingLink => (
													<SelectItem
														key={meetingLink.id}
														value={meetingLink.link}
													>
														<div className="flex flex-col">
															{meetingLink.name}
															<span className="text-xs text-muted-foreground">
																{meetingLink.link}
															</span>
														</div>
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									) : null}
									{selectedMeetingLink ? (
										<div className="h-full w-full flex flex-col items-center">
											<div className="w-full text-left">
												<Link
													to={selectedMeetingLink}
													target="_blank"
													className="text-sm text-muted-foreground"
												>
													Open in new tab{' '}
													<ExternalLinkIcon className="size-4" />
												</Link>
											</div>
											<iframe
												title="Hubspot Meeting"
												src={`${selectedMeetingLink}?embed=true`}
												className="w-full h-full"
											/>
										</div>
									) : null}
								</div>
							)}
						</motion.div>
					) : null}

					<Suspense>
						<Await resolve={miniGuestForms}>
							{miniGuestForms =>
								miniGuestForms && miniGuestForms.length > 0
									? miniGuestForms.map(miniGuestForm => (
											<MiniGuestForm
												key={miniGuestForm.id}
												guestId={guest.id}
												guestRating={guest.rating ?? undefined}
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
							setExistingForm(null)
							navigate(
								serialize({
									tab: currentTab,
									q: query,
									detailsTab: existingForm ? existingForm.title : 'about',
								}),
							)
						}}
					/>
				</>
			) : null}
		</>
	)
}
