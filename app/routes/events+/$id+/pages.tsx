import {EventDetails} from '@/components/events/details/index.tsx'
import MobileEventToolbox from '@/components/events/mobile-toolbox.tsx'
import {RegistrationFormBuilder} from '@/components/events/registration-form-builder/index.tsx'
import EventToolbox from '@/components/events/toolbox.tsx'
import ArticleContainer from '@/components/ui/article-container.tsx'
import {TabsLink} from '@/components/ui/tabs.tsx'
import {requireUser} from '@/utils/auth/auth.server.ts'
import {prisma} from '@/utils/data/db.server.ts'
import {shiftHexColor} from '@/utils/misc/colors.ts'
import {invariantResponse} from '@epic-web/invariant'
import {useQueryState} from 'nuqs'
import {useEffect, useState} from 'react'
import {Outlet} from 'react-router'
import {type PreviewEventConfig} from '../p.$id+/index'
import {type Route} from './+types/pages.ts'

export {Route}

export async function loader({
	request,
	params,
}: {
	request: Request
	params: {id: string}
}) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId},
		select: {
			id: true,
			title: true,
			startDate: true,
			capacity: true,
			endDate: true,
			timezone: true,
			description: true,
			externalLandingPageUrl: true,
			placeholderImageNumber: true,
			externalRsvpUrl: true,
			draft: true,
			cancelledAt: true,
			waitlistEnabledAt: true,
			type: true,
			logo: {select: {id: true, variants: {select: {url: true}}}},
			guests: {
				select: {
					id: true,
					rsvp: true,
					contact: {
						select: {
							firstName: true,
							lastName: true,
						},
					},
				},
				where: {
					OR: [
						{
							event: {waitlistEnabledAt: {not: null}},
							reviewStatus: 'APPROVED',
						},
						{event: {waitlistEnabledAt: null}},
					],
				},
			},
			user: {
				select: {
					firstName: true,
					lastName: true,
				},
			},
			form: {
				select: {
					id: true,
					submitButtonText: true,
					redirectTo: true,
					termsConsentUrl: true,
					termsConsentText: true,
					termsConsentRequired: true,
					marketingConsentUrl: true,
					marketingConsentText: true,
					marketingConsentRequired: true,
					steps: {
						select: {
							id: true,
							number: true,
							title: true,
							subTitle: true,
							fields: {
								select: {
									id: true,
									order: true,
									type: true,
									name: true,
									placeholder: true,
									label: true,
									base: true,
									labelHidden: true,
									required: true,
									customFieldId: true,
									customFieldType: true,
								},
							},
						},
						orderBy: {
							number: 'asc',
						},
					},
				},
			},
			address: {
				select: {
					id: true,
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
					latitude: true,
					longitude: true,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			client: {
				select: {
					id: true,
					name: true,
					slug: true,
				},
			},
			eventConfig: {
				select: {
					font: true,
					titleColor: true,
					accentColor: true,
					textColor: true,
					btnColor: true,
					bgColor: true,
					showAttendance: true,
					showLocation: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const guests = event.guests
		// .filter(guest => guest.rsvp === Rsvp.YES)
		.map(guest => ({
			id: guest.id,
			firstName: guest.contact.firstName,
			lastName: guest.contact.lastName,
		}))

	const eventLogoAdded = !!event?.logo
	const eventLogoUrl = event?.logo?.variants[0]?.url

	const recommendedFontNames = [
		'Poppins',
		'DM Sans',
		'Roboto',
		'Raleway',
		'Urbanist',
	]

	const recommendedFonts = await prisma.fontInfo.findMany({
		where: {family: {in: recommendedFontNames}},
	})

	const customFields = await prisma.customField.findMany({
		where: {clientId},
	})

	const googleMapsAPIKey = process.env.GOOGLE_MAPS_API_KEY

	return {
		event,
		guests,
		client: event.client,
		form: event.form,
		customFields,
		recommendedFonts,
		eventLogoAdded,
		eventLogoUrl,
		googleMapsAPIKey,
	}
}

export default function EventPages({loaderData}: Route.ComponentProps) {
	const {
		event,
		client,
		recommendedFonts,
		googleMapsAPIKey,
		form,
		customFields,
		eventLogoAdded,
		eventLogoUrl,
		guests,
	} = loaderData
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)
	const [searchTab] = useQueryState('tab')
	const tab = searchTab ?? 'landing'
	const [currentStep, setCurrentStep] = useState(1)

	useEffect(() => {
		if (previewEventConfig) {
			setEventConfig(previewEventConfig)
		}
	}, [previewEventConfig])

	return (
		<>
			<MobileEventToolbox
				event={event}
				client={client}
				recommendedFonts={recommendedFonts}
				setPreviewEventConfig={setPreviewEventConfig}
			/>

			<div className="flex flex-col pb-[150px] md:pb-0">
				<h1 className="font-unbounded mb-2">Design your event page</h1>
				<div className="flex gap-x-8 grow items-center relative overflow-x-auto mb-2">
					<TabsLink
						to="?tab=landing"
						prefetch="intent"
						active={tab === 'landing'}
					>
						Your event page
					</TabsLink>
					<TabsLink to="?tab=form" prefetch="intent" active={tab === 'form'}>
						Your Questionnaire
					</TabsLink>
				</div>
				<div
					className="relative w-full rounded-xl border overflow-hidden"
					style={{
						backgroundColor: eventConfig?.bgColor ? eventConfig.bgColor : '',
						borderColor: eventConfig?.bgColor
							? shiftHexColor(eventConfig.bgColor, 50)
							: '',
					}}
					suppressHydrationWarning
				>
					<div className="flex">
						<ArticleContainer
							className="max-sm:pt-10 flex-grow p-4 sm:p-10"
							size="lg"
						>
							{tab === 'landing' ? (
								<EventDetails
									event={event}
									guests={guests}
									eventConfig={eventConfig}
									mode="preview"
									eventLogoAdded={eventLogoAdded}
									isEventAdmin={true}
									eventLogoUrl={eventLogoUrl}
									googleMapsAPIKey={googleMapsAPIKey}
								/>
							) : form && tab === 'form' ? (
								<RegistrationFormBuilder
									form={form}
									event={event}
									formStepNumber={currentStep}
									setFormStepNumber={setCurrentStep}
									eventLogoAdded={eventLogoAdded}
									isEventAdmin={true}
									eventLogoUrl={eventLogoUrl}
									eventConfig={eventConfig}
									customFields={customFields}
								/>
							) : null}
						</ArticleContainer>
						<EventToolbox
							event={event}
							client={client}
							recommendedFonts={recommendedFonts}
							setPreviewEventConfig={setPreviewEventConfig}
						/>
					</div>
				</div>

				<Outlet />
			</div>
		</>
	)
}
