import {invariantResponse} from '@epic-web/invariant'
import {
	BrushIcon,
	DocumentAttachmentIcon,
	EyeIcon,
	PlusSignCircleIcon,
} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {EventDetails} from '~/components/event_details'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {Field, SwitchField} from '~/components/forms'
import {H1} from '~/components/h1'
import {Spinner} from '~/components/spinner.tsx'
import ArticleContainer from '~/components/ui/article_container.tsx'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher.ts'
import {useIsMobile} from '~/hooks/use-mobile.tsx'
import {type action as upsertExternalLandingPageAction} from '~/routes/api+/events+/$id+/external-landing-page.tsx'
import {type action as createStepAction} from '~/routes/api+/registration_forms+/$id.steps+/route.tsx'
import {requireUser} from '~/utils/auth.server'
import {shiftHexColor} from '~/utils/colors.ts'
import {prisma} from '~/utils/db.server'
import {formatLink} from '~/utils/link.ts'
import {cn} from '~/utils/misc.tsx'
import EventConfigForm from '../../p.$id+/__event_config_form.tsx'
import {type PreviewEventConfig} from '../../p.$id+/index.tsx'
import RegistrationFormBuilder from './__registration_form_builder__+/index.tsx'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'Pages',
	actions: (data: LoaderReturnType) => [
		{
			to: `/events/${data.event.id}/edit`,
			label: 'edit event',
			variant: 'default',
		},
	],
}

export async function loader({request, params}: LoaderFunctionArgs) {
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
			hideInternalLandingPage: true,
			externalRsvpUrl: true,
			draft: true,
			cancelledAt: true,
			user: {
				select: {
					firstName: true,
					lastName: true,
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
									reviewStatus: ReviewStatus.APPROVED,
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
		},
	})

	const customFields = await prisma.customField.findMany({
		where: {clientId},
	})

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

	return {event, form: event.form, customFields, recommendedFonts}
}

export default function ConfigBase() {
	const {event, form, customFields, recommendedFonts} =
		useLoaderData<typeof loader>()
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)
	const isMobile = useIsMobile()

	useEffect(() => {
		if (previewEventConfig) {
			setEventConfig(previewEventConfig)
		}
	}, [previewEventConfig])

	const [configFormOpen, setConfigFormOpen] = useState(false)

	const [currentTab, setCurrentTab] = useQueryState('tab')

	const [createFormOpen, setCreateFormOpen] = useState(false)
	const createStepFetcher = useAsyncFetcher<typeof createStepAction>()
	const createStepFormRef = useRef<HTMLFormElement | null>(null)

	async function createStep() {
		if (createStepFetcher.state === 'idle' && createStepFormRef.current) {
			const data = await createStepFetcher.submit(createStepFormRef.current)
			if (data?.status === 'success') {
				setCreateFormOpen(false)
				setCurrentTab(`step_${data.stepNumber}`)
			}
		}
	}

	const [externalLandingPageUrl, setExternalLandingPageUrl] = useState(
		event.externalLandingPageUrl ?? '',
	)
	const [hideInternalLandingPage, setHideInternalLandingPage] = useState<
		'on' | 'off'
	>(event.hideInternalLandingPage ? 'on' : 'off')
	const [externalLandingPageFormOpen, setExternalLandingPageFormOpen] =
		useState(false)
	const upsertExtenralLandingPageFormRef = useRef<HTMLFormElement | null>(null)
	const upsertExternalLandingPageFetcher =
		useAsyncFetcher<typeof upsertExternalLandingPageAction>()
	async function upsertExternalLandingPage() {
		if (
			upsertExternalLandingPageFetcher.state === 'idle' &&
			upsertExtenralLandingPageFormRef.current
		) {
			const data = await upsertExternalLandingPageFetcher.submit(
				upsertExtenralLandingPageFormRef.current,
			)
			if (data?.status === 'success') {
				setExternalLandingPageFormOpen(false)
			}
		}
	}

	return (
		<>
			<Tabs
				value={currentTab ?? 'main'}
				onValueChange={newValue =>
					setCurrentTab(newValue !== 'main' ? newValue : null)
				}
			>
				<div className="flex flex-col gap-y-2">
					<H1 className="mb-0">Event Pages</H1>
					<TabsList className="w-fit items-start">
						<TabsTrigger value="main">Main Page</TabsTrigger>
						{form ? (
							<>
								{form.steps.map(step => (
									<TabsTrigger
										key={`step-${step.number}-trigger`}
										value={`step_${step.number}`}
									>
										Registration Form
										{form.steps.length > 1 ? ` - ${step.number}` : ''}
									</TabsTrigger>
								))}
								<Tooltip>
									<TooltipTrigger asChild>
										<Dialog
											open={createFormOpen}
											onOpenChange={setCreateFormOpen}
										>
											<DialogTrigger asChild>
												<Button
													type="button"
													variant="link"
													className="h-auto py-0 flex items-center"
													onClick={() => setCreateFormOpen(true)}
												>
													Add Step
													<PlusSignCircleIcon className="size-4" />
												</Button>
											</DialogTrigger>
											<DialogContent>
												<DialogTitle>Add a new step</DialogTitle>
												<createStepFetcher.Form
													ref={createStepFormRef}
													action={`/api/registration_forms/${form.id}/steps`}
													method="POST"
												>
													<AuthenticityTokenInput />
													<HoneypotInputs />
													<Field
														labelProps={{children: 'Title'}}
														inputProps={{name: 'title'}}
													/>
													<Field
														labelProps={{children: 'Sub-Title'}}
														inputProps={{name: 'subTitle'}}
													/>
													<Button
														type="button"
														disabled={createStepFetcher.state !== 'idle'}
														onClick={createStep}
													>
														Add Step
													</Button>
												</createStepFetcher.Form>
											</DialogContent>
										</Dialog>
									</TooltipTrigger>
									<TooltipContent>Add a new step</TooltipContent>
								</Tooltip>
							</>
						) : null}
					</TabsList>
				</div>
				<div
					className="relative w-full rounded-xl p-4 sm:p-10 border"
					style={{
						backgroundColor: eventConfig?.bgColor ? eventConfig.bgColor : '',
						borderColor: eventConfig?.bgColor
							? shiftHexColor(eventConfig.bgColor, 50)
							: '',
					}}
				>
					<div
						className={cn(
							'flex items-center w-full absolute top-3 left-0 px-3',
							!currentTab || currentTab === 'main'
								? 'justify-between'
								: 'justify-end',
						)}
					>
						{!currentTab || currentTab === 'main' ? (
							<div className="flex items-center gap-x-2">
								<Tooltip>
									<TooltipTrigger asChild>
										<Button
											type="button"
											variant="default"
											size={isMobile ? 'icon' : 'default'}
											onClick={() => setExternalLandingPageFormOpen(true)}
											className="relative z-10"
										>
											<DocumentAttachmentIcon className="size-4" />
											<span className="max-sm:sr-only">
												External landing page
											</span>
										</Button>
									</TooltipTrigger>
									<TooltipContent>External landing page</TooltipContent>
								</Tooltip>
								{event.hideInternalLandingPage ? (
									<span className="text-xs text-muted-foreground">
										Redirect option enabled
									</span>
								) : null}
							</div>
						) : null}
						<div className="flex items-center gap-x-3">
							<Tooltip>
								<TooltipTrigger asChild>
									<div className="relative group">
										<div className="absolute transitiona-all duration-750 opacity-20 -inset-px bg-gradient-to-r from-[#44BCFF] via-[#FF44EC] to-[#FF675E] rounded-xl blur-md group-hover:opacity-100 group-hover:-inset-1 group-hover:duration-200 animate-tilt"></div>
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
								to={`/events/p/${event.id}${form && currentTab?.split('_')[0] === 'step' ? '/register' : ''}`}
								className={buttonVariants({variant: 'default'})}
								target="_blank"
							>
								<span className="max-sm:sr-only">Preview</span>
								<EyeIcon className="size-4" />
							</Link>
						</div>
					</div>
					{form && currentTab?.split('_')[0] === 'step' ? (
						<RegistrationFormBuilder
							form={form}
							eventConfig={eventConfig}
							customFields={customFields}
						/>
					) : (
						<TabsContent value="main" className="!my-0">
							<ArticleContainer>
								<EventDetails
									event={event}
									eventConfig={eventConfig}
									mode="preview"
								/>
							</ArticleContainer>
						</TabsContent>
					)}
				</div>
			</Tabs>

			<EventFloatingMenu
				eventId={event.id}
				guestCount={event._count.guests}
				cancelled={event.cancelledAt !== null}
			/>

			<EventConfigForm
				event={event}
				recommendedFonts={recommendedFonts}
				open={configFormOpen}
				setOpen={setConfigFormOpen}
				setPreviewEventConfig={setPreviewEventConfig}
			/>
			<Dialog
				open={externalLandingPageFormOpen}
				onOpenChange={setExternalLandingPageFormOpen}
			>
				<DialogContent>
					<DialogTitle>Manage External landing page</DialogTitle>

					<upsertExternalLandingPageFetcher.Form
						ref={upsertExtenralLandingPageFormRef}
						action={`/api/events/${event.id}/external-landing-page`}
						method="POST"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<Field
							labelProps={{
								children: (
									<span className="flex justify-between">
										External Landing Page URL
										{externalLandingPageUrl ? (
											<Link
												to={formatLink(externalLandingPageUrl)}
												target="_blank"
											>
												{' '}
												Preview
											</Link>
										) : null}
									</span>
								),
							}}
							inputProps={{
								name: 'externalLandingPageUrl',
								defaultValue: event.externalLandingPageUrl ?? '',
								placeholder: 'https://your-landing-page.fr',
								value: externalLandingPageUrl,
								onChange: e => {
									const newValue = e.target.value
									setExternalLandingPageUrl(newValue)
									if (!newValue) setHideInternalLandingPage('off')
								},
							}}
						/>
						<SwitchField
							labelProps={{children: 'Redirect Localista Landing Page'}}
							disabled={externalLandingPageUrl === ''}
							disabledMessage="Add external landing page before enabling redirect"
							inputProps={{
								name: 'hideInternalLandingPage',
								defaultValue: event.hideInternalLandingPage ? 'on' : 'off',
							}}
							value={hideInternalLandingPage}
							onValueChange={value => setHideInternalLandingPage(value)}
						/>

						<Button
							type="button"
							disabled={upsertExternalLandingPageFetcher.state !== 'idle'}
							onClick={upsertExternalLandingPage}
						>
							Save
							<Spinner
								active={upsertExternalLandingPageFetcher.state !== 'idle'}
								className="size-4"
							/>
						</Button>
					</upsertExternalLandingPageFetcher.Form>
				</DialogContent>
			</Dialog>
		</>
	)
}
