import {invariantResponse} from '@epic-web/invariant'
import {
	Cancel01Icon,
	CheckmarkCircle01Icon,
	DocumentValidationIcon,
} from '@hugeicons/react'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {
	Await,
	Link,
	useFetcher,
	useLoaderData,
	useNavigate,
	useNavigation,
} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import * as QrCode from 'qrcode'
import {Suspense, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {ContactAvatar} from '~/components/contact_avatar'
import {GuestAbout} from '~/components/guest_details_sheet/guest_about'
import {GuestNotes} from '~/components/guest_details_sheet/guest_notes'
import {MiniGuestForm} from '~/components/mini_guest_form'
import {
	MiniGuestFormForm,
	type MiniGuestFormType,
} from '~/components/mini_guest_form_form'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	ResponsiveSheetFooter,
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '~/components/ui/responsive-sheet'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {type action as toggleGuestAction} from '~/routes/api+/workshop_sessions+/$id.toggleGuest'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests.server'
import {cn} from '~/utils/misc'

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
		user,
	} = await requireUser(request)
	const {guestId, workshopId, sessionId} = params
	invariantResponse(guestId, 'Guest ID is required', {status: 400})
	invariantResponse(sessionId, 'Session ID is required', {status: 400})
	invariantResponse(workshopId, 'Workshop ID is required', {status: 400})

	const guest = await prisma.guest.findUnique({
		where: {
			id: guestId,
			...(user.admin ? {} : {contact: {clientId}}),
		},
		select: {
			id: true,
			eventId: true,
			notes: true,
			rating: true,
			consentedToTermsAt: true,
			consentedToMarketingAt: true,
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

	const customFields = await prisma.customField.findMany({
		where: {clientId},
		select: {
			id: true,
			name: true,
			label: true,
			datatype: true,
			defaultData: true,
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

	const session = await prisma.workshopSession.findUnique({
		where: {id: sessionId, workshop: {id: workshopId}},
		select: {
			id: true,
			workshopId: true,
			workshop: {
				select: {
					eventId: true,
				},
			},
			endedAt: true,
			attendances: {
				select: {
					guest: {
						select: {
							id: true,
						},
					},
				},
			},
		},
	})

	const registrationForm = await prisma.registrationForm.findUnique({
		where: {
			eventId: session?.workshop.eventId,
		},
		select: {
			id: true,
			termsConsentUrl: true,
			marketingConsentUrl: true,
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	const sessionEnded = session.endedAt !== null
	const isAttending = session.attendances.some(
		attendance => attendance.guest.id === guestId,
	)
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
			checkedIn,
			checkedOut,
			pending: !checkedIn && !checkedOut,
			qrCodeUrl,
		},
		customFields,
		contact: guest.contact,
		guestListFieldInfos,
		session,
		isAttending,
		sessionEnded,
		miniGuestForms,
		registrationForm,
		eventId: session.workshop.eventId,
	}
}

export default function GuestDetails() {
	const {
		guest,
		contact,
		guestListFieldInfos,
		session,
		isAttending,
		sessionEnded,
		registrationForm,
		miniGuestForms,
		eventId,
		customFields,
	} = useLoaderData<typeof loader>()
	const csrfToken = useAuthenticityToken()
	const guestAttendanceFetcher = useFetcher<typeof toggleGuestAction>()
	const [currentTab, setCurrentTab] = useQueryState('detailsTab')
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [query] = useQueryState('q')
	const navigate = useNavigate()
	const navigation = useNavigation()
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
	]

	async function toggleGuestAttendance(guestId: string) {
		if (guestAttendanceFetcher.state === 'idle') {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('guestId', guestId)
			guestAttendanceFetcher.submit(formData, {
				action: `/api/workshop_sessions/${session.id}/toggleGuest`,
				method: 'POST',
			})
		}
	}

	return (
		<Tabs
			value={currentTab ?? 'about'}
			onValueChange={setCurrentTab}
			defaultValue="about"
			className="mx-auto flex flex-col w-full h-full grow overflow-hidden"
		>
			<ResponsiveSheetHeader className="items-center gap-x-2 mt-4 !px-0">
				<div className="flex md:flex-col items-center gap-x-2 justify-between w-full">
					<div className="flex items-center gap-x-2 md:flex-col">
						<ContactAvatar contact={contact} className="size-12 border" />
						<ResponsiveSheetTitle className="text-left">
							{`${contact.firstName} ${contact.lastName}`}
						</ResponsiveSheetTitle>
					</div>
					<div className="flex md:flex-col items-center gap-x-2">
						{navigation.state !== 'idle' ? (
							<Button variant="default" disabled>
								Edit
							</Button>
						) : (
							<Link
								to={`/events/${guest.eventId}/workshops/${session.workshopId}/sessions/${session.id}/guests/${guest.id}/edit${serialize(
									{
										detailsTab: currentTab,
										tab,
										q: query,
									},
								)}`}
								className={cn(
									buttonVariants({variant: 'default'}),
									'order-1 md:order-2',
								)}
							>
								Edit
							</Link>
						)}
					</div>
				</div>
			</ResponsiveSheetHeader>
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
			</TabsList>

			<TabsContent
				key="about-tab-content"
				value="about"
				className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:grow"
			>
				<GuestAbout
					guest={guest}
					customFields={customFields}
					eventId={eventId}
					contact={contact}
					guestListFieldInfos={guestListFieldInfos}
					showTermsConsent={!!registrationForm?.termsConsentUrl}
					showMarketingConsent={!!registrationForm?.marketingConsentUrl}
					hideControls
				/>
			</TabsContent>
			<TabsContent
				key="notes-tab-content"
				value="notes"
				className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:grow"
			>
				<GuestNotes guest={guest} />
			</TabsContent>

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
			{!currentTab || currentTab === 'about' ? (
				<ResponsiveSheetFooter className="pb-0 !flex-col gap-y-2 pt-3">
					<Button
						variant={isAttending ? 'success' : 'primary'}
						type="button"
						disabled={guestAttendanceFetcher.state !== 'idle'}
						onClick={() => toggleGuestAttendance(guest.id)}
						className="group"
					>
						{isAttending ? (
							<span className="flex items-center gap-x-3">
								{sessionEnded ? 'Attended' : 'Attending'} Workshop
								<Cancel01Icon className="size-4" />
							</span>
						) : (
							<span className="flex items-center gap-x-3">
								Mark as {sessionEnded ? 'Attended' : 'Attending'} Workshop
								<CheckmarkCircle01Icon className="size-4" />
							</span>
						)}
					</Button>
				</ResponsiveSheetFooter>
			) : null}
		</Tabs>
	)
}
