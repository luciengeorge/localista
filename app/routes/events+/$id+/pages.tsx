import {EventDetails} from '@/components/events/details/details.tsx'
import {RegistrationFormBuilder} from '@/components/events/registration-form-builder/index.tsx'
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
import {convert} from 'html-to-text'
import {useQueryState} from 'nuqs'
import {useEffect, useState} from 'react'
import {Outlet} from 'react-router'
import {toast} from 'sonner'
import CopyIcon from '~/app/components/icons/copy-icon.tsx'
import {EnvelopePlusIcon} from '~/app/components/icons/envelope_plus_icon.tsx'
import PenIcon from '~/app/components/icons/pen-icon.tsx'
import SpeechBubbleIcon from '~/app/components/icons/speech-bubble-icon.tsx'
import WhatsAppIcon from '~/app/components/icons/whatsapp-icon.tsx'
import {Link} from '~/app/components/ui/link.tsx'
import {ScrollArea} from '~/app/components/ui/scroll-area.tsx'
import {getEventPublicUrl} from '~/app/utils/events/events.ts'
import {FormInner} from '../p.$id+/__event_config_form'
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
	const [toolboxOpen, setToolboxOpen] = useState(true)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)
	const [searchTab] = useQueryState('tab')
	const tab = searchTab ?? 'landing'
	const [currentStep, setCurrentStep] = useState(1)

	const prefilledShareText = encodeURIComponent(
		`Join me at ${event.title}\n\n${convert(event.description || '')}${event.description ? '\n\n' : ''}${getEventPublicUrl(
			{
				eventId: event.id,
				clientSlug: client.slug,
				externalUrl: event.externalLandingPageUrl,
			},
		)}`,
	)

	useEffect(() => {
		if (previewEventConfig) {
			setEventConfig(previewEventConfig)
		}
	}, [previewEventConfig])

	const [configFormOpen, setConfigFormOpen] = useState(false)

	const [showCopied, setShowCopied] = useState(false)
	function toggleShowCopied() {
		setShowCopied(true)
		setTimeout(() => {
			setShowCopied(false)
		}, 2000)
	}

	return (
		<>
			<div className="flex flex-col">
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
									isEventAdmin={true}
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
								'absolute right-0 top-0 h-full lg:relative lg:h-auto w-[45px] bg-accent transition-all border-l flex-shrink-0',
								{
									'w-[300px] xl:w-[375px]': toolboxOpen,
								},
							)}
						>
							<p
								className={cn(
									'absolute top-20 left-1/2 -translate-x-1/2 [writing-mode:sideways-lr] font-heading text-2xl tracking-widest uppercase',
									{hidden: toolboxOpen},
								)}
							>
								Toolbox
							</p>
							<Button
								type="button"
								variant="default"
								size="icon"
								className={cn(
									'absolute top-1 z-20',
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
							<ScrollArea>
								<div className={cn('mt-10 p-4', {hidden: !toolboxOpen})}>
									<h2 className="font-unbounded normal-case text-2xl">
										Your toolbox
									</h2>
									<div className="flex flex-col xl:flex-row xl:items-center xl:justify-center gap-2 mt-2">
										<Link
											to={`/events/p/${event.id}`}
											target="_blank"
											rel="noreferrer"
											type="button"
											variant="default"
											size="default"
											className="!flex items-center gap-x-2 !py-5"
										>
											<PageIcon className="size-8 shrink-0" />
											<span className="text-xs">See event page</span>
										</Link>

										<Link
											to={`/events/${event.id}/edit`}
											type="button"
											variant="default"
											size="default"
											className="!flex items-center gap-x-2 !py-5"
										>
											<PenIcon className="size-6 shrink-0" />
											<span className="text-xs">Edit event details</span>
										</Link>
									</div>
									<h3 className="font-unbounded font-medium text-base mt-2">
										Share
									</h3>
									<div className="grid grid-cols-4 gap-2 mt-2">
										<Button
											type="button"
											variant="default"
											className="w-full !aspect-square !h-auto !text-xxs xl:!text-xs !p-0"
											spanClassName="flex-col !gap-0 whitespace-break-spaces leading-none"
											onClick={() => {
												navigator.clipboard.writeText(
													`${window.location.origin}/events/p/${event.id}`,
												)
												toast.success('Event link copied to clipboard')
												toggleShowCopied()
											}}
										>
											<CopyIcon className="size-8 shrink-0" />
											{showCopied ? 'Copied' : 'Copy Link'}
										</Button>
										<Link
											to={`/events/${event.id}/communication`}
											variant="default"
											className="w-full !aspect-square !h-auto !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0"
										>
											<EnvelopePlusIcon className="fill-black size-6 shrink-0" />
											Email
										</Link>
										<Link
											to={`sms:?body=${prefilledShareText}`}
											variant="default"
											className="w-full !aspect-square !h-auto !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0"
											onClick={() => {
												navigator.clipboard.writeText(
													`${window.location.origin}/events/p/${event.id}`,
												)
												toast.success('Event link copied to clipboard')
												toggleShowCopied()
											}}
										>
											<SpeechBubbleIcon className="size-8 shrink-0" />
											SMS
										</Link>
										<Link
											to={`https://wa.me/?text=${prefilledShareText}`}
											variant="default"
											className="w-full !aspect-square !h-auto !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0"
											onClick={() => {
												navigator.clipboard.writeText(
													`${window.location.origin}/events/p/${event.id}`,
												)
												toast.success('Event link copied to clipboard')
												toggleShowCopied()
											}}
										>
											<WhatsAppIcon className="size-8 shrink-0" />
											WhatsApp
										</Link>
									</div>
									<h3 className="font-unbounded font-medium text-base mt-2">
										Customize
									</h3>
									<FormInner
										event={event}
										recommendedFonts={recommendedFonts}
										setOpen={setConfigFormOpen}
										setPreviewEventConfig={setPreviewEventConfig}
									/>
								</div>
							</ScrollArea>
						</div>
					</div>
				</div>

				<Outlet />
			</div>
			{/* <EventConfigForm
				event={event}
				recommendedFonts={recommendedFonts}
				open={configFormOpen}
				setOpen={setConfigFormOpen}
				setPreviewEventConfig={setPreviewEventConfig}
			/> */}
		</>
	)
}
