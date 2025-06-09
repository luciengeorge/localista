import {ContactAvatar} from '@/components/contacts/contact-avatar'
import {EmptyState} from '@/components/empty-state'
import {GuestSheetAbout} from '@/components/guests/guest-sheet/about'
import {MiniGuestForm} from '@/components/guests/guest-sheet/mini-form/mini-guest-form'
import {
	MiniGuestFormForm,
	type MiniGuestFormType,
} from '@/components/guests/guest-sheet/mini-form/mini-guest-form-form'
import {GuestSheetNotes} from '@/components/guests/guest-sheet/notes'
import {CalendarIcon} from '@/components/icons/calendar-icon'
import {ChecklistIcon} from '@/components/icons/checklist-icon'
import {CloudIcon} from '@/components/icons/cloud-icon'
import {FlameIcon} from '@/components/icons/flame-icon'
import {MicrophoneIcon} from '@/components/icons/microphone-icon'
import PenIcon from '@/components/icons/pen-icon'
import TickMarkIcon from '@/components/icons/tick-mark-icon'
import {UserCrownIcon} from '@/components/icons/user_crown_icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {ReviewRegistrationForm} from '@/components/review-registration-form'
import {Button} from '@/components/ui/button'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from '@/components/ui/hybrid-tooltip'
import {Link} from '@/components/ui/link'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '@/components/ui/responsive-sheet'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import {TabsLink} from '@/components/ui/tabs'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {useIsMobile} from '@/hooks/use-mobile'
import {type action as ChangeLeadTypeAction} from '@/routes/api+/guests+/$id+/change-lead-type'
import {TabsSchema, serialize} from '@/routes/events+/$id+/guests'
import {type LoaderReturnType} from '@/routes/events+/$id+/guests+/$guestId+/index'
import {cn} from '@/utils/misc/misc'
import {
	AlertCircleIcon,
	Calendar03Icon,
	CorporateIcon,
	DocumentValidationIcon,
	UserGroupIcon,
	Video02Icon,
} from '@hugeicons/react'
import {ContactLeadType, EventType, ReviewStatus} from '@prisma/client'
import {ExternalLinkIcon} from 'lucide-react'
import {motion} from 'motion/react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {Suspense, useState} from 'react'
import {Await, useNavigate, useNavigation} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'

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
}

export function GuestSheetInner({loaderData}: GuestSheetInnerProps) {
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
		{
			value: 'notes',
			label: 'Notes',
		},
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
			<ResponsiveSheetHeader className="relative mt-4 items-center gap-x-2 !px-0">
				{guestContactLeadType ? (
					<HybridTooltip>
						<HybridTooltipTrigger asChild>
							<div className="absolute left-1 top-4 flex size-8 flex-col justify-end rounded-md border">
								{guestContactLeadType === ContactLeadType.HOT ? (
									<FlameIcon className="absolute-center h-full shrink-0" />
								) : (
									<CloudIcon className="absolute-center h-full shrink-0" />
								)}
							</div>
						</HybridTooltipTrigger>
						<HybridTooltipContent>
							{guestContactLeadType === ContactLeadType.HOT ? 'Hot' : 'Cold'}{' '}
							Lead
						</HybridTooltipContent>
					</HybridTooltip>
				) : null}
				<div className="flex w-full items-center justify-between gap-x-2 md:flex-col">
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
								'size-[50px] rounded-2xl border transition-[width,height] sm:size-[100px] sm:rounded-3xl',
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
								<ResponsiveSheetTitle className="font-heading text-xl font-medium sm:text-2xl">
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
										<PenIcon className="size-4" />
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
											'flex items-center gap-x-2 text-lg font-medium text-foreground',
											collapseHeader
												? 'max-w-[250px] text-start text-sm'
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

										<span className="c-text-inherit">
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
											? 'max-w-[200px] text-start text-xs'
											: 'text-center',
									)}
								>
									{contact.companyPosition}
								</p>
							</div>
						</div>
					</div>
				</div>
				{!guestContactLeadType && (!detailsTab || detailsTab === 'about') ? (
					<div>
						<div className="mt-2 flex items-center justify-center gap-x-4">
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
										'absolute left-1/2 top-1/2 shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)]',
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
										'absolute left-1/2 top-1/2 shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)]',
										isMobile ? 'size-8' : 'size-10',
									)}
								/>
								<span className="text-xxs">Cold Lead</span>
							</Button>
						</div>
					</div>
				) : null}
				{!isMobile ? (
					<nav className="relative flex grow items-center gap-x-8 overflow-x-auto">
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
										active={detailsTab?.split('-')[0] === miniGuestForm.title}
									>
										{miniGuestForm.title}
										<div className="flex h-6 min-w-5 shrink-0 items-center justify-center rounded bg-secondary-100 px-1">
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
								<div className="flex h-6 min-w-5 shrink-0 items-center justify-center rounded bg-secondary-100 px-1">
									{guest.reviewStatus === ReviewStatus.PENDING ? (
										<AlertCircleIcon className="size-4 text-warning" />
									) : guest.reviewStatus === ReviewStatus.APPROVED ? (
										<TickMarkIcon className="size-4 text-success" />
									) : (
										<XMarkIcon className="size-4 text-destructive" />
									)}
								</div>
							</TabsLink>
						) : null}
					</nav>
				) : (
					<div className="mt-2 flex items-center justify-center gap-x-3">
						<Button
							type="button"
							variant="default"
							size="icon-lg"
							onClick={() => setDetailsTab('about')}
							className={cn(
								'relative flex flex-col justify-end rounded-full border bg-secondary-100',
								!detailsTab || detailsTab === 'about'
									? 'border-black'
									: 'border-transparent hover:border-black',
							)}
						>
							<UserCrownIcon className="absolute left-1/2 top-1/2 size-6 !shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)] [&>path]:fill-[#adadad] [&>path]:stroke-black [&>path]:stroke-[5px]" />
							<span className="text-xxs">About</span>
						</Button>
						<Button
							type="button"
							variant="default"
							size="icon-lg"
							onClick={() => setDetailsTab('notes')}
							className={cn(
								'relative flex flex-col justify-end rounded-full border bg-secondary-100',
								detailsTab === 'notes'
									? 'border-black'
									: 'border-transparent hover:border-black',
							)}
						>
							<MicrophoneIcon className="absolute left-1/2 top-1/2 size-8 !shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)]" />
							<span className="text-xxs">Notes</span>
						</Button>
						{miniGuestForms?.[0] ? (
							<Button
								type="button"
								variant="default"
								size="icon-lg"
								onClick={() =>
									miniGuestForms[0]?.title &&
									setDetailsTab(miniGuestForms[0].title)
								}
								className={cn(
									'relative flex flex-col justify-end rounded-full border bg-secondary-100',
									detailsTab?.split('-')[0] === miniGuestForms[0].title
										? 'border-black'
										: 'border-transparent hover:border-black',
								)}
							>
								<ChecklistIcon className="absolute left-1/2 top-1/2 size-8 !shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)]" />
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
									'relative flex flex-col justify-end rounded-full border bg-secondary-100',
									detailsTab === 'bookedMeetings'
										? 'border-black'
										: 'border-transparent hover:border-black',
								)}
							>
								<CalendarIcon className="absolute left-1/2 top-1/2 size-8 !shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)]" />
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
									'relative flex flex-col justify-end rounded-full border bg-secondary-100',
									detailsTab === 'registration-review'
										? 'border-black'
										: 'border-transparent hover:border-black',
								)}
							>
								{guest.reviewStatus === ReviewStatus.PENDING ? (
									<AlertCircleIcon className="absolute left-1/2 top-1/2 size-6 !shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)]" />
								) : guest.reviewStatus === ReviewStatus.APPROVED ? (
									<TickMarkIcon className="absolute left-1/2 top-1/2 size-6 !shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)]" />
								) : (
									<XMarkIcon className="absolute left-1/2 top-1/2 size-6 !shrink-0 -translate-x-1/2 -translate-y-[calc(50%+5px)]" />
								)}
								<span className="text-xxs">Review</span>
							</Button>
						) : null}
					</div>
				)}
			</ResponsiveSheetHeader>

			{detailsTab === 'about' ? (
				<motion.div
					initial={{opacity: 0}}
					animate={{opacity: !detailsTab || detailsTab === 'about' ? 1 : 0}}
					transition={{duration: 0.1, ease: 'easeInOut'}}
					className="mt-0 flex h-1/2 flex-grow flex-col outline-none"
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
			) : (
				<>
					{detailsTab === 'notes' ? (
						<motion.div
							initial={{opacity: 0}}
							animate={{opacity: 1}}
							transition={{duration: 0.1, ease: 'easeInOut'}}
							className="mt-0 flex h-1/2 flex-grow flex-col outline-none"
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
							className="mt-0 flex h-1/2 flex-grow flex-col outline-none"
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
								'mt-0 flex grow flex-col justify-between outline-none',
							)}
						>
							{meetingLinks?.length === 0 ? (
								<div className="flex h-full flex-col items-center justify-start">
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
								<div className="flex h-full flex-col items-start justify-start">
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
										<div className="flex h-full w-full flex-col items-center">
											<div className="w-full text-left">
												<Link
													to={selectedMeetingLink}
													target="_blank"
													rel="noreferrer"
													className="text-sm text-muted-foreground"
												>
													Open in new tab{' '}
													<ExternalLinkIcon className="size-4" />
												</Link>
											</div>
											<iframe
												title="Hubspot Meeting"
												src={`${selectedMeetingLink}?embed=true`}
												className="h-full w-full"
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
			)}
		</>
	)
}
