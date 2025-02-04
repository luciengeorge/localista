import {invariantResponse} from '@epic-web/invariant'
import {
	Cancel01Icon,
	DocumentValidationIcon,
	Tick02Icon,
} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
// import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {
	Await,
	Link,
	useLoaderData,
	useNavigate,
	useNavigation,
	useParams,
} from '@remix-run/react'
import {EyeIcon} from 'lucide-react'
import {useQueryState} from 'nuqs'
import * as QrCode from 'qrcode'
import {Suspense, useState} from 'react'
import {ContactAvatar} from '~/components/contact_avatar'
import {Error} from '~/components/error'
import {GuestAbout} from '~/components/guest_details_sheet/guest_about'
import {GuestNotes} from '~/components/guest_details_sheet/guest_notes'
import {MiniGuestForm} from '~/components/mini_guest_form'
import {
	type MiniGuestFormType,
	MiniGuestFormForm,
} from '~/components/mini_guest_form_form'
import {ReviewRegistrationForm} from '~/components/review-registration-form'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '~/components/ui/responsive-sheet'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests.server'
import {cn} from '~/utils/misc'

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
			consentedToMarkettingAt: true,
			contact: {
				omit: {createdAt: true, updatedAt: true, clientId: true},
				include: {
					client: {
						select: {
							customFields: {
								select: {
									id: true,
									label: true,
									name: true,
									datatype: true,
									defaultData: true,
									contactCustomFields: {
										where: {contact: {guests: {some: {id}}}},
										select: {
											id: true,
											data: true,
											customFieldId: true,
											contactId: true,
										},
									},
								},
							},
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
		},
	})

	const registrationForm = await prisma.registrationForm.findUniqueOrThrow({
		where: {
			eventId: event.id,
		},
		select: {
			id: true,
			termsConsentUrl: true,
			markettingConsentUrl: true,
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
	const qrCodeUrl = await QrCode.toDataURL(guest.id)

	const guestListFieldInfos = await getGuestlistFieldInfos(guest.eventId)

	return {
		guest: {
			...guest,
			qrCodeUrl,
			checkedIn,
			checkedOut,
			pending: !checkedIn && !checkedOut,
		},
		registrationForm,
		contactRegFormCustomFields,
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
	} = useLoaderData<typeof loader>()
	const [currentTab, setCurrentTab] = useQueryState('detailsTab')
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const [query] = useQueryState('q')
	const navigate = useNavigate()
	const [existingForm, setExistingForm] = useState<MiniGuestFormType | null>(
		null,
	)
	const navigation = useNavigation()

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
			<ResponsiveSheetHeader className="items-center gap-x-2 mt-4 !px-0">
				<div className="flex md:flex-col items-center gap-x-2 justify-between w-full">
					<div className="flex items-center gap-x-2 md:flex-col">
						<ContactAvatar contact={contact} className="size-12 border" />
						<ResponsiveSheetTitle>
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
								to={`/events/${eventId}/guests/${guest.id}/edit${serialize({
									detailsTab: currentTab,
									tab,
									q: query,
								})}`}
								className={cn(buttonVariants({variant: 'default'}))}
							>
								Edit
							</Link>
						)}
					</div>
				</div>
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
									<EyeIcon className="size-4 text-orange-500 animate-caret-blink" />
								) : guest.reviewStatus === ReviewStatus.APPROVED ? (
									<Tick02Icon className="size-4 text-green-500" />
								) : (
									<Cancel01Icon className="size-4 text-destructive-500" />
								)}
							</div>
						</TabsTrigger>
					) : null}
				</TabsList>
			</ResponsiveSheetHeader>

			<TabsContent
				key="about-tab-content"
				value="about"
				className="flex flex-col justify-between outline-none mt-0 !h-[0px] data-[state=active]:grow"
			>
				<GuestAbout
					guest={guest}
					eventId={eventId}
					contact={contact}
					guestListFieldInfos={guestListFieldInfos}
					showTermsConsent={!!registrationForm.termsConsentUrl}
					showMarkettingConsent={!!registrationForm.markettingConsentUrl}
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
