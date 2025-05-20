import {EventDetails} from '@/components/events/details/details.tsx'
import EventLogoForm from '@/components/events/details/event-logo-form.tsx'
import {eventLogoSizePx} from '@/components/events/logo.tsx'
import {RegistrationFormBuilder} from '@/components/events/registration-form-builder/index.tsx'
import {ShareEventBanner} from '@/components/events/share-event-banner'
import PageIcon from '@/components/icons/page-icon.tsx'
import ArticleContainer from '@/components/ui/article-container.tsx'
import {Button} from '@/components/ui/button.tsx'
import {TabsLink} from '@/components/ui/tabs.tsx'
import {requireUser} from '@/utils/auth/auth.server.ts'
import {prisma} from '@/utils/data/db.server.ts'
import {shiftHexColor} from '@/utils/misc/colors.ts'
import {cn} from '@/utils/misc/misc.ts'
import {invariantResponse} from '@epic-web/invariant'
import {ArrowDownDoubleIcon} from '@hugeicons/react'
import {useQueryState} from 'nuqs'
import {useEffect, useState} from 'react'
import {Outlet} from 'react-router'
import EventConfigForm from '../p.$id+/__event_config_form'
import {type PreviewEventConfig} from '../p.$id+/index'
import {type Route} from './+types/pages.ts'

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
			_count: {
				select: {
					guests: {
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
				},
			},
			eventConfig: {
				select: {
					titleColor: true,
					titleFont: true,
					titleFontSize: true,
					accentColor: true,
					accentFont: true,
					accentFontSize: true,
					textColor: true,
					textFont: true,
					textFontSize: true,
					btnColor: true,
					bgColor: true,
					showAttendance: true,
					showLocation: true,
				},
			},
		},
	})

	const eventLogoAdded = !!event?.logo
	const eventLogoUrl = event?.logo?.variants[0]?.url

	invariantResponse(event, 'Event not found', {status: 404})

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
	} = loaderData
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [toolboxOpen, setToolboxOpen] = useState(false)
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

	const [configFormOpen, setConfigFormOpen] = useState(false)

	return (
		<>
			<div className="flex flex-col">
				<h1 className="font-unbounded mb-2">Design your event page</h1>
				<ShareEventBanner
					title="Share this form"
					event={event}
					client={client}
					className="mb-2"
				/>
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
					<EventLogoForm
						eventId={event.id}
						eventLogoAdded={eventLogoAdded}
						eventLogoUrl={eventLogoUrl}
						className="absolute !top-3 left-3"
						size={eventLogoSizePx}
					/>
					{/* <div className="flex items-center justify-end gap-x-3 w-fit absolute top-3 right-3">
						<Tooltip>
							<TooltipTrigger asChild>
								<div className="relative group">
									<div className="absolute transition-all duration-750 opacity-20 -inset-px bg-gradient-to-r from-[#44BCFF] via-[#FF44EC] to-[#FF675E] rounded-xl blur-md group-hover:opacity-100 group-hover:-inset-1 group-hover:duration-200 animate-tilt"></div>
									<Button
										type="button"
										variant="default"
										size="icon"
										onClick={() => setConfigFormOpen(true)}
										className="relative z-10"
									>
										<span className="sr-only">Customise pages theme</span>
										<BrushIcon className="size-4" />
									</Button>
								</div>
							</TooltipTrigger>
							<TooltipContent>Customise pages theme</TooltipContent>
						</Tooltip>
						<Link
							to={`/events/p/${event.id}`}
							className={cn(
								buttonVariants({variant: 'default'}),
								'flex items-center gap-2',
							)}
							target="_blank"
							rel="noreferrer"
						>
							<span className="max-sm:sr-only">Preview event page</span>
							<EyeIcon className="size-4" />
						</Link>
					</div> */}
					<div className="flex">
						<ArticleContainer
							className="max-sm:pt-20 flex-grow p-4 sm:p-10"
							size="lg"
						>
							{tab === 'landing' ? (
								<EventDetails
									event={event}
									eventConfig={eventConfig}
									mode="preview"
									eventLogoAdded={eventLogoAdded}
									eventLogoUrl={eventLogoUrl}
									googleMapsAPIKey={googleMapsAPIKey}
								/>
							) : form && tab === 'form' ? (
								<RegistrationFormBuilder
									form={form}
									formStepNumber={currentStep}
									setFormStepNumber={setCurrentStep}
									eventConfig={eventConfig}
									customFields={customFields}
								/>
							) : null}
						</ArticleContainer>
						<div
							className={cn(
								'absolute right-0 top-0 md:relative w-[45px] bg-accent transition-all border-l flex-shrink-0',
								{
									'w-[300px] xl:w-[375px]': toolboxOpen,
								},
							)}
						>
							<Button
								type="button"
								variant="default"
								size="icon"
								className={cn(
									'absolute top-1',
									toolboxOpen ? 'left-1' : 'left-1/2 -translate-x-1/2',
								)}
								onClick={() => setToolboxOpen(!toolboxOpen)}
							>
								<ArrowDownDoubleIcon
									className={cn(
										'size-4 transition-transform',
										toolboxOpen ? '-rotate-90' : 'rotate-90',
									)}
								/>
							</Button>
							<div className={cn('mt-10 p-4', {hidden: !toolboxOpen})}>
								<h3 className="font-unbounded normal-case text-2xl">
									Your toolbox
								</h3>
								<div className="flex items-center justify-center gap-x-3">
									<Button type="button">
										<PageIcon className="fill-black size-4" />
										<span className="hidden sm:inline">Event page</span>
									</Button>
								</div>
							</div>
						</div>
					</div>
				</div>

				<Outlet />
			</div>
			<EventConfigForm
				event={event}
				recommendedFonts={recommendedFonts}
				open={configFormOpen}
				setOpen={setConfigFormOpen}
				setPreviewEventConfig={setPreviewEventConfig}
			/>
		</>
	)
}
