import {invariantResponse} from '@epic-web/invariant'
import {
	BrushIcon,
	Edit01Icon,
	EyeIcon,
	ImageAdd01Icon,
	MinusSignIcon,
	PlusSignCircleIcon,
} from '@hugeicons/react'
import {EventType, ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {
	AuthenticityTokenInput,
	useAuthenticityToken,
} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {toast} from 'sonner'
import {EventDetails} from '~/components/events/event-details.tsx'
import {EventFloatingMenu} from '~/components/events/event_floating_menu.tsx'
import {Field} from '~/components/forms'
import ArticleContainer from '~/components/ui/article-container.tsx'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import {H2} from '~/components/ui/heading.tsx'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher.ts'
import {type action as logoAction} from '~/routes/api+/events+/$id+/logo.tsx'
import {type action as createStepAction} from '~/routes/api+/registration_forms+/$id.steps+/route.tsx'
import {requireUser} from '~/utils/auth/auth.server.ts'
import {prisma} from '~/utils/data/db.server.ts'
import {shiftHexColor} from '~/utils/misc/colors.ts'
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

	const eventLogoAdded = !!event?.logo
	const eventLogoUrl = event?.logo?.variants[0].url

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

	return {
		event,
		form: event.form,
		customFields,
		recommendedFonts,
		eventLogoAdded,
		eventLogoUrl,
	}
}

export default function ConfigBase() {
	const {
		event,
		form,
		customFields,
		recommendedFonts,
		eventLogoAdded,
		eventLogoUrl,
	} = useLoaderData<typeof loader>()
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)
	const ownedEvent = event.type === EventType.OWNED

	const logoInputRef = useRef<HTMLInputElement | null>(null)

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

	const logoFetcher = useAsyncFetcher<typeof logoAction>()
	const csrfToken = useAuthenticityToken()
	async function addChangeLogo(e: React.ChangeEvent<HTMLInputElement>) {
		if (e.target.files && e.target.files[0]) {
			const formData = new FormData()
			formData.append('logo', e.target.files[0])
			formData.append('intent', 'add-change')
			formData.append('csrf', csrfToken)
			const promise = logoFetcher.submit(formData, {
				method: 'POST',
				action: `/api/events/${event.id}/logo`,
				encType: 'multipart/form-data',
			})
			toast.promise(promise, {loading: 'Uploading logo...'})
			await promise
			logoInputRef.current!.value = ''
		}
	}

	async function removeLogo() {
		const formData = new FormData()
		formData.append('intent', 'remove')
		formData.append('csrf', csrfToken)
		const promise = logoFetcher.submit(formData, {
			method: 'POST',
			action: `/api/events/${event.id}/logo`,
		})
		toast.promise(promise, {loading: 'Removing logo...'})
		await promise
	}

	return (
		<>
			<Tabs
				value={currentTab ?? 'main'}
				onValueChange={newValue =>
					setCurrentTab(newValue !== 'main' ? newValue : null)
				}
			>
				<div>
					<H2 className="mb-0">Event Pages</H2>
					<TabsList className="w-fit items-start">
						<TabsTrigger value="main">Main Page</TabsTrigger>
						{ownedEvent && form ? (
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
								<Dialog open={createFormOpen} onOpenChange={setCreateFormOpen}>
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
							</>
						) : null}
					</TabsList>
				</div>
				<TabsContent value="main" className="my-0!">
					<div
						className="relative w-full rounded-xl p-4 sm:p-10 border"
						style={{
							backgroundColor: eventConfig?.bgColor ? eventConfig.bgColor : '',
							borderColor: eventConfig?.bgColor
								? shiftHexColor(eventConfig.bgColor, 50)
								: '',
						}}
						suppressHydrationWarning
					>
						<div className="absolute top-3 left-3 flex-flex-col gap-y-3 ">
							<input
								ref={logoInputRef}
								type="file"
								hidden
								accept="image/jpeg, image/jpg, image/png, image/webp"
								onChange={addChangeLogo}
							/>
							<div className="flex items-center gap-x-2">
								{!eventLogoAdded ? (
									<>
										<Button
											type="button"
											variant="default"
											size="icon"
											onClick={() => logoInputRef.current?.click()}
											className="size-14 rounded-md"
										>
											<span className="sr-only">Add Logo</span>
											<ImageAdd01Icon className="size-6" />
										</Button>
										<p className="hidden sm:block text-xs text-muted-foreground">
											Add your logo
										</p>
									</>
								) : (
									<>
										<img
											src={eventLogoUrl}
											alt="Custom event logo"
											className="size-14 object-cover rounded-md border-1 bg-muted overflow-hidden"
										/>
										<div className="flex flex-col gap-y-2 justify-between">
											<Tooltip>
												<TooltipTrigger asChild>
													<Button
														type="button"
														variant="default"
														size="icon-sm"
														onClick={() => logoInputRef.current?.click()}
														className=""
													>
														<span className="sr-only">Change Logo</span>
														<Edit01Icon className="size-4" />
													</Button>
												</TooltipTrigger>
												<TooltipContent>Change Logo</TooltipContent>
											</Tooltip>
											<Tooltip>
												<TooltipTrigger asChild>
													<Button
														type="button"
														variant="destructive"
														size="icon-sm"
														onClick={() => removeLogo()}
														className="bg-white text-destructive border"
													>
														<span className="sr-only">Remove Logo</span>
														<MinusSignIcon className="size-4" />
													</Button>
												</TooltipTrigger>
												<TooltipContent>Remove Logo</TooltipContent>
											</Tooltip>
										</div>
									</>
								)}
							</div>
						</div>
						<div className="flex items-center justify-end gap-x-3 w-fit absolute top-3 right-3">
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
								to={`/events/p/${event.id}`}
								className={buttonVariants({variant: 'default'})}
								target="_blank"
							>
								<span className="max-sm:sr-only">Preview event page</span>
								<EyeIcon className="size-4" />
							</Link>
						</div>
						<ArticleContainer>
							<EventDetails
								event={event}
								eventConfig={eventConfig}
								mode="preview"
							/>
						</ArticleContainer>
					</div>
				</TabsContent>
				{ownedEvent && form && currentTab?.split('_')[0] === 'step' ? (
					<div
						className="relative w-full rounded-xl p-4 sm:p-10 border"
						style={{
							backgroundColor: eventConfig?.bgColor ? eventConfig.bgColor : '',
							borderColor: eventConfig?.bgColor
								? shiftHexColor(eventConfig.bgColor, 50)
								: '',
						}}
					>
						<div className="flex items-center justify-end gap-x-3 w-fit absolute top-3 right-3">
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
								to={`/events/p/${event.id}/register?step=${currentTab?.split('_')[1] ?? '1'}`}
								className={buttonVariants({variant: 'default'})}
								target="_blank"
							>
								Preview form
								<EyeIcon className="size-4" />
							</Link>
						</div>
						<RegistrationFormBuilder
							form={form}
							eventConfig={eventConfig}
							customFields={customFields}
						/>
					</div>
				) : null}
			</Tabs>

			<EventFloatingMenu
				eventId={event.id}
				eventType={event.type}
				guestCount={event._count.guests}
				cancelled={!!event.cancelledAt}
				waitlistEnabled={!!event.waitlistEnabledAt}
			/>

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
