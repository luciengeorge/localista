import {invariantResponse} from '@epic-web/invariant'
import {
	AlertCircleIcon,
	Cancel01Icon,
	CorporateIcon,
	DocumentValidationIcon,
	PencilEdit02Icon,
	Tick02Icon,
} from '@hugeicons/react'
import {GuestLeadType, ReviewStatus} from '@prisma/client'
// import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {
	Await,
	useLoaderData,
	useNavigate,
	useNavigation,
	useParams,
} from '@remix-run/react'
import {ChevronLeftIcon} from 'lucide-react'
import {useQueryState} from 'nuqs'
import {Suspense, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {ContactAvatar} from '~/components/contact_avatar'
import {Error} from '~/components/error'
import {GuestAbout} from '~/components/guest_details_sheet/guest_about'
import {GuestNotes} from '~/components/guest_details_sheet/guest_notes'
import {CalendarIcon} from '~/components/icons/calendar-icon'
import {ChecklistIcon} from '~/components/icons/checklist-icon'
import {CloudIcon} from '~/components/icons/cloud-icon'
import {FlameIcon} from '~/components/icons/flame-icon'
import {MicrophoneIcon} from '~/components/icons/microphone-icon'
import {MiniGuestForm} from '~/components/mini_guest_form'
import {
	type MiniGuestFormType,
	MiniGuestFormForm,
} from '~/components/mini_guest_form_form'
import {ReviewRegistrationForm} from '~/components/review-registration-form'
import {Button} from '~/components/ui/button'
import {Link} from '~/components/ui/link'
import {
	ResponsiveSheetDescription,
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '~/components/ui/responsive-sheet'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as ChangeLeadTypeAction} from '~/routes/api+/guests+/$id+/change-lead-type'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests.server'

export const CONVERSATION_CREATE_KEY = 'conversationCreate'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Guest | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Guest | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.guest.eventId}/guests/${data?.guest.id}`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
		user,
	} = await requireUser(request)

	const id = params.guestId
	invariantResponse(id, 'Guest ID is required', {status: 404})

	const customFields = await prisma.customField.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			datatype: true,
			defaultData: true,
			name: true,
			label: true,
		},
	})

	const guest = await prisma.guest.findUnique({
		where: {
			id,
			...(user.admin ? {} : {contact: {clientId}}),
		},
		select: {
			id: true,
			eventId: true,
			notes: true,
			rating: true,
			reviewStatus: true,
			rsvp: true,
			consentedToTermsAt: true,
			consentedToMarketingAt: true,
			leadType: true,
			contact: {
				omit: {createdAt: true, updatedAt: true, clientId: true},
				include: {
					contactCustomFields: {
						select: {
							id: true,
							data: true,
							customFieldId: true,
							contactId: true,
						},
					},
					owner: {
						select: {
							firstName: true,
							lastName: true,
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

	const event = await prisma.event.findUniqueOrThrow({
		where: {id: guest.eventId},
		select: {
			id: true,
			waitlistEnabledAt: true,
			type: true,
		},
	})

	const registrationForm = await prisma.registrationForm.findUniqueOrThrow({
		where: {
			eventId: event.id,
		},
		select: {
			id: true,
			termsConsentUrl: true,
			marketingConsentUrl: true,
			steps: {
				select: {
					id: true,
					title: true,
					subTitle: true,
					fields: {
						select: {
							id: true,
							label: true,
							name: true,
							customFieldId: true,
						},
						orderBy: {order: 'asc'},
					},
				},
				orderBy: {number: 'asc'},
			},
		},
	})
	const contactRegFormCustomFields = await prisma.contactCustomField.findMany({
		where: {contactId: guest.contact.id},
		select: {
			id: true,
			data: true,
			customFieldId: true,
			customField: {
				select: {
					id: true,
					label: true,
					name: true,
					datatype: true,
					defaultData: true,
				},
			},
		},
	})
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

	const guestListFieldInfos = await getGuestlistFieldInfos(guest.eventId)

	return {
		guest: {
			...guest,
			checkedIn,
			checkedOut,
			pending: !checkedIn && !checkedOut,
		},
		registrationForm,
		contactRegFormCustomFields,
		customFields,
		event,
		contact: guest.contact,
		user,
		userId: user.id,
		eventId: guest.eventId,
		guestListFieldInfos,
		miniGuestForms,
	}
}

export default function GuestPane() {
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
	} = useLoaderData<typeof loader>()
	const isMobile = useIsMobile()
	const [currentTab, setCurrentTab] = useQueryState('detailsTab')
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [query] = useQueryState('q')
	const navigate = useNavigate()

	const [existingForm, setExistingForm] = useState<MiniGuestFormType | null>(
		null,
	)
	const navigation = useNavigation()

	const csrf = useAuthenticityToken()
	const updateLeadTypeFetcher = useAsyncFetcher<typeof ChangeLeadTypeAction>()
	async function updateLeadType(leadType: GuestLeadType) {
		await updateLeadTypeFetcher.submit(
			{
				leadType,
				csrf,
			},
			{method: 'POST', action: `/api/guests/${guest.id}/change-lead-type`},
		)
	}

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

	return (
		<Tabs
			value={currentTab ?? 'about'}
			onValueChange={setCurrentTab}
			defaultValue="about"
			className="mx-auto flex flex-col w-full h-full grow overflow-hidden"
		>
			<ResponsiveSheetHeader className="relative items-center gap-x-2 mt-4 !px-0">
				{!isMobile || !currentTab || currentTab === 'about' ? (
					<>
						{guest.leadType ? (
							<Tooltip>
								<TooltipTrigger asChild>
									<div className="absolute top-1 left-1 flex flex-col justify-end border bg-accent rounded-md size-8">
										{guest.leadType === GuestLeadType.HOT ? (
											<FlameIcon className="absolute-center shrink-0 h-full" />
										) : (
											<CloudIcon className="absolute-center shrink-0 h-full" />
										)}
									</div>
								</TooltipTrigger>
								<TooltipContent>
									{guest.leadType === GuestLeadType.HOT ? 'Hot' : 'Cold'} Lead
								</TooltipContent>
							</Tooltip>
						) : null}
						<div className="flex md:flex-col items-center gap-x-2 justify-between w-full">
							<div className="w-full flex flex-col items-center gap-2">
								<ContactAvatar
									contact={contact}
									className="size-[180px] sm:size-[200px] border rounded-2xl sm:rounded-3xl"
								/>
								<div className="flex items-center gap-x-3">
									<ResponsiveSheetTitle className="font-medium font-body text-xl sm:text-2xl">
										{`${contact.firstName} ${contact.lastName}`}
									</ResponsiveSheetTitle>
									<Link
										to={`/events/${eventId}/guests/${guest.id}/edit${serialize({
											detailsTab: currentTab,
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
								</div>
								<ResponsiveSheetDescription className="flex flex-col items-center gap-y-1">
									<p className="flex items-center gap-x-2 text-lg text-foreground font-medium">
										<CorporateIcon className="size-6" strokeWidth={2} />
										<span className="text-inherit">{contact.companyName}</span>
									</p>
									<p className="text-muted-foreground">
										{contact.companyPosition}
									</p>
								</ResponsiveSheetDescription>
							</div>
						</div>
						{!guest.leadType ? (
							<div>
								<p className="text-xs text-center text-muted-foreground">
									Mark lead type to see other guest features
								</p>
								<div className="flex justify-center items-center gap-x-4 mt-2">
									<Button
										type="button"
										disabled={updateLeadTypeFetcher.state !== 'idle'}
										variant="primary"
										size="icon-xl"
										className="relative flex flex-col justify-end border border-foreground"
										onClick={() => updateLeadType(GuestLeadType.HOT)}
									>
										<FlameIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 shrink-0" />
										<span className="text-xxs">Hot Lead</span>
									</Button>
									<Button
										type="button"
										disabled={updateLeadTypeFetcher.state !== 'idle'}
										variant="destructive"
										size="icon-xl"
										className="relative flex flex-col justify-end border border-foreground"
										onClick={() => updateLeadType(GuestLeadType.COLD)}
									>
										<CloudIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-10 shrink-0" />
										<span className="text-xxs">Cold Lead</span>
									</Button>
								</div>
							</div>
						) : null}
						{!isMobile ? (
							<TabsList className="bg-transparent flex items-center justify-start flex-nowrap h-auto">
								{tabs.map(tab => (
									<TabsTrigger
										key={`${tab.value}-tab`}
										value={tab.value}
										className="!bg-transparent border-b-4 pb-1 sm:pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2 min-h-12"
									>
										<span>{tab.label}</span>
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
												className="!bg-transparent border-b-4 pb-1 sm:pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2 min-h-12"
											>
												{miniGuestForm.title}
												<div className="bg-secondary-100 shrink-0 min-w-5 px-1 h-6 rounded flex items-center justify-center">
													<DocumentValidationIcon className="size-4 text-gray-500" />
												</div>
											</TabsTrigger>
										))
									: null}
								{event.waitlistEnabledAt ? (
									<TabsTrigger
										value="registration-review"
										className="!bg-transparent border-b-4 pb-1 sm:pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-medium rounded-none outline-none text-sm font-thin flex items-center gap-x-2 min-h-12"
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
									</TabsTrigger>
								) : null}
							</TabsList>
						) : guest.leadType ? (
							<div className="flex items-center justify-center gap-x-3">
								<Button
									type="button"
									variant="default"
									size="icon-lg"
									onClick={() => setCurrentTab('notes')}
									className="relative rounded-full flex flex-col justify-end bg-secondary-200"
								>
									<MicrophoneIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
									<span className="text-xxs">Notes</span>
								</Button>
								{miniGuestForms?.[0] ? (
									<Button
										type="button"
										variant="default"
										size="icon-lg"
										onClick={() => setCurrentTab(miniGuestForms[0].title)}
										className="relative rounded-full flex flex-col justify-end bg-secondary-200"
									>
										<ChecklistIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
										<span className="text-xxs">Form</span>
									</Button>
								) : null}
								<Button
									type="button"
									variant="default"
									size="icon-lg"
									onClick={() => setCurrentTab('meetings')}
									className="relative rounded-full flex flex-col justify-end bg-secondary-200"
								>
									<CalendarIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(50%+5px)] size-8 !shrink-0" />
									<span className="text-xxs">Meetings</span>
								</Button>
							</div>
						) : null}
					</>
				) : (
					<>
						<Button
							type="button"
							onClick={() => setCurrentTab(null)}
							variant="unset"
							size="unset"
							shape="unset"
							className="absolute top-1 left-1 text-muted-foreground hover:text-primary"
						>
							<ChevronLeftIcon className="size-4" />
							Back to Main Profile
						</Button>
						<ResponsiveSheetTitle className="text-start font-medium font-body text-xl sm:text-2xl mt-4">
							{`${contact.firstName} ${contact.lastName}`} - {currentTab}
						</ResponsiveSheetTitle>
					</>
				)}
			</ResponsiveSheetHeader>

			<TabsContent
				key="about-tab-content"
				value="about"
				className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:grow"
			>
				<GuestAbout
					guest={guest}
					eventId={eventId}
					eventType={event.type}
					contact={contact}
					guestListFieldInfos={guestListFieldInfos}
					showTermsConsent={!!registrationForm.termsConsentUrl}
					showMarketingConsent={!!registrationForm.marketingConsentUrl}
					customFields={customFields}
				/>
			</TabsContent>
			<TabsContent
				key="notes-tab-content"
				value="notes"
				className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:grow"
			>
				<GuestNotes guest={guest} />
			</TabsContent>
			{event.waitlistEnabledAt ? (
				<TabsContent
					key="registration-review-tab-content"
					value="registration-review"
					className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:grow"
				>
					<ReviewRegistrationForm
						registrationForm={registrationForm}
						contactRegFormCustomFields={contactRegFormCustomFields}
						contact={contact}
						guest={guest}
					/>
				</TabsContent>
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
		</Tabs>
	)
}

export function ErrorBoundary() {
	const {id: eventId} = useParams()
	const [query] = useQueryState('q')
	return (
		<Error statusCode={404}>
			<Error.Title>Guest not found</Error.Title>
			<Error.Message>The guest you're looking for doesn't exist</Error.Message>
			<Error.CTA to={`/events/${eventId}/guests${serialize({q: query})}`}>
				Go back to guests
			</Error.CTA>
		</Error>
	)
}
