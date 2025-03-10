import {
	AlertCircleIcon,
	Cancel01Icon,
	CorporateIcon,
	DocumentValidationIcon,
	PencilEdit02Icon,
	PlusSignIcon,
	Tick02Icon,
} from '@hugeicons/react'
import {ContactLeadType, EventType, ReviewStatus} from '@prisma/client'
// import {ReviewStatus} from '@prisma/client'
import {Await, useNavigate, useNavigation} from '@remix-run/react'
import {motion} from 'motion/react'
import {useQueryState} from 'nuqs'
import {Suspense, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {ContactAvatar} from '~/components/contact_avatar'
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
import {TabsLink, TabsTriggerBaseClassName} from '~/components/ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as ChangeLeadTypeAction} from '~/routes/api+/guests+/$id+/change-lead-type'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc'

import {UserCrownIcon} from '~/components/icons/user_crown_icon'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {type loader} from '~/routes/events+/$id+/guests+/$guestId+/index'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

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
	const [detailsTab, setDetailsTab] = useQueryState('detailsTab')
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [query] = useQueryState('q')
	const navigate = useNavigate()
	const navigation = useNavigation()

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
					<Tooltip>
						<TooltipTrigger asChild>
							<div className="absolute top-1 left-1 flex flex-col justify-end border bg-accent rounded-md size-8">
								{guestContactLeadType === ContactLeadType.HOT ? (
									<FlameIcon className="absolute-center shrink-0 h-full" />
								) : (
									<CloudIcon className="absolute-center shrink-0 h-full" />
								)}
							</div>
						</TooltipTrigger>
						<TooltipContent>
							{guestContactLeadType === ContactLeadType.HOT ? 'Hot' : 'Cold'}{' '}
							Lead
						</TooltipContent>
					</Tooltip>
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
								'border rounded-2xl sm:rounded-3xl transition-[width,height]',
								collapseHeader
									? 'size-[80px] sm:size-[100px]'
									: 'size-[180px] sm:size-[200px]',
							)}
							fallbackClassName="text-3xl"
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
										to={`/events/${eventId}/guests/${guest.id}/edit${serialize({
											detailsTab: detailsTab,
											tab,
											q: query,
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
								<p
									className={cn(
										'flex items-center gap-x-2 text-lg text-foreground font-medium',
										collapseHeader
											? 'text-start text-sm max-w-[250px]'
											: 'text-lg',
									)}
								>
									<CorporateIcon
										className={cn(collapseHeader ? 'size-4' : 'size-6')}
										strokeWidth={2}
									/>
									<span className="text-inherit">{contact.companyName}</span>
								</p>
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
								to={`?detailsTab=${tab.value}`}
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
												to={`?detailsTab=${miniGuestForm.title}`}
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
									meetingLinks?.length === 0 ? (
										<Link
											to="/settings/integrations"
											variant="link"
											className={cn(TabsTriggerBaseClassName, 'pt-0')}
										>
											Meetings{' '}
											<PlusSignIcon className="size-4" variant="solid" />
										</Link>
									) : meetingLinks?.length === 1 ? (
										<Link
											to={meetingLinks[0].link}
											target="_blank"
											variant="link"
											className={cn(TabsTriggerBaseClassName, 'pt-0')}
										>
											Meetings{' '}
											<PlusSignIcon className="size-4" variant="solid" />
										</Link>
									) : (
										<DropdownMenu>
											<DropdownMenuTrigger asChild>
												<Button
													type="button"
													variant="link"
													className={cn(TabsTriggerBaseClassName, 'pt-0')}
												>
													Meetings{' '}
													<PlusSignIcon className="size-4" variant="solid" />
												</Button>
											</DropdownMenuTrigger>
											<DropdownMenuContent className="max-w-72">
												{meetingLinks?.map(meetingLink => (
													<DropdownMenuItem key={meetingLink.id} asChild>
														<Link
															to={meetingLink.link}
															target="_blank"
															className="break-words text-wrap"
														>
															{meetingLink.link}
														</Link>
													</DropdownMenuItem>
												))}
											</DropdownMenuContent>
										</DropdownMenu>
									)
								) : null}
								{event.waitlistEnabledAt ? (
									<TabsLink
										to={`?detailsTab=registration-review`}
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
							meetingLinks?.length === 0 ? (
								<Link
									to="/settings/integrations"
									variant="default"
									size="icon-lg"
									className={cn(
										'relative !rounded-full !flex flex-col bg-secondary-100 border !justify-end',
										detailsTab === 'meetings'
											? 'border-black'
											: 'border-transparent hover:border-black',
									)}
								>
									<CalendarIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
									<span className="text-xxs">Meetings</span>
								</Link>
							) : meetingLinks?.length === 1 ? (
								<Link
									to={meetingLinks[0].link}
									target="_blank"
									variant="default"
									size="icon-lg"
									className={cn(
										'relative !rounded-full !flex flex-col bg-secondary-100 border !justify-end',
										detailsTab === 'meetings'
											? 'border-black'
											: 'border-transparent hover:border-black',
									)}
								>
									<CalendarIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
									<span className="text-xxs">Meetings</span>
								</Link>
							) : (
								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<Button
											type="button"
											variant="default"
											size="icon-lg"
											className={cn(
												'relative rounded-full flex flex-col justify-end bg-secondary-100 border',
												detailsTab === 'meetings'
													? 'border-black'
													: 'border-transparent hover:border-black',
											)}
										>
											<CalendarIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
											<span className="text-xxs">Meetings</span>
										</Button>
									</DropdownMenuTrigger>
									<DropdownMenuContent className="max-w-72">
										{meetingLinks?.map(meetingLink => (
											<DropdownMenuItem key={meetingLink.id} asChild>
												<Link
													to={meetingLink.link}
													target="_blank"
													className="break-words text-wrap"
												>
													{meetingLink.link}
												</Link>
											</DropdownMenuItem>
										))}
									</DropdownMenuContent>
								</DropdownMenu>
							)
						) : null}
					</div>
				) : null}
			</ResponsiveSheetHeader>

			<motion.div
				initial={{opacity: 0}}
				animate={{opacity: !detailsTab || detailsTab === 'about' ? 1 : 0}}
				transition={{duration: 0.1, ease: 'easeInOut'}}
				className={cn(
					'flex flex-col justify-between outline-none mt-0 !h-[0px]',
					!detailsTab || detailsTab === 'about' ? 'grow' : 'order-last',
				)}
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

			{!workshopsMode ? (
				<>
					<motion.div
						initial={{opacity: 0}}
						animate={{opacity: detailsTab === 'notes' ? 1 : 0}}
						transition={{duration: 0.1, ease: 'easeInOut'}}
						className={cn(
							'flex flex-col justify-between outline-none mt-0 !h-[0px]',
							detailsTab === 'notes' ? 'grow' : 'order-last',
						)}
					>
						<GuestSheetNotes guest={guest} />
					</motion.div>

					{event.waitlistEnabledAt &&
					registrationForm &&
					contactRegFormCustomFields ? (
						<motion.div
							initial={{opacity: 0}}
							animate={{opacity: detailsTab === 'registration-review' ? 1 : 0}}
							transition={{duration: 0.1, ease: 'easeInOut'}}
							className={cn(
								'flex flex-col justify-between outline-none mt-0 !h-[0px]',
								detailsTab === 'registration-review' ? 'grow' : 'order-last',
							)}
						>
							<ReviewRegistrationForm
								registrationForm={registrationForm}
								contactRegFormCustomFields={contactRegFormCustomFields}
								contact={contact}
								guest={guest}
							/>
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
									tab,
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
