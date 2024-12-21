import {invariantResponse} from '@epic-web/invariant'
import {BrushIcon, EyeIcon, PlusSignIcon} from '@hugeicons/react'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {EventDetails} from '~/components/event_details'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {Field} from '~/components/forms'
import {H1} from '~/components/h1'
import ArticleContainer from '~/components/ui/article_container.tsx'
import {Button} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import Link from '~/components/ui/link.tsx'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as createStepAction} from '~/routes/api+/registration_forms+/$id.steps+/route.tsx'
import {requireUser} from '~/utils/auth.server'
import {darkenHexColor, shiftHexColor} from '~/utils/colors.ts'
import {prisma} from '~/utils/db.server'
import EventConfigForm from '../../p.$id+/__event_config_form.tsx'
import {type PreviewEventConfig} from '../../p.$id+/_index.tsx'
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
					guests: true,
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
				},
			},
			form: {
				select: {
					id: true,
					submitButtonText: true,
					redirectTo: true,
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

	return {event, form: event.form, recommendedFonts}
}

export default function ConfigBase() {
	const {event, form, recommendedFonts} = useLoaderData<typeof loader>()
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)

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

	return (
		<>
			<Tabs
				value={currentTab ?? 'main'}
				onValueChange={newValue =>
					setCurrentTab(newValue !== 'main' ? newValue : null)
				}
			>
				<div className="flex flex-col items-center mx-auto">
					<div className="flex items-center gap-x-3">
						<H1>Event Pages</H1>
						<Tooltip>
							<TooltipTrigger>
								<Button
									type="button"
									variant="primary"
									size="icon"
									onClick={() => setConfigFormOpen(true)}
								>
									<span className="sr-only">Customise event pages</span>
									<BrushIcon className="size-4" />
								</Button>
							</TooltipTrigger>
							<TooltipContent>Customise event pages</TooltipContent>
						</Tooltip>
					</div>
					<TabsList className="w-fit">
						<TabsTrigger value="main">Main Page</TabsTrigger>
						{form ? (
							<>
								{form.steps.map(step => (
									<TabsTrigger
										key={`step-${step.number}-trigger`}
										value={`step_${step.number}`}
									>
										Reg. Form
										{form.steps.length > 1 ? ` - ${step.number}` : ''}
									</TabsTrigger>
								))}
								<TooltipProvider>
									<Tooltip>
										<TooltipTrigger>
											<Dialog
												open={createFormOpen}
												onOpenChange={setCreateFormOpen}
											>
												<DialogTrigger>
													<Button
														type="button"
														variant="ghost"
														className="text-muted hover:text-primary hover:bg-secondary-100"
														onClick={() => setCreateFormOpen(true)}
													>
														<span className="sr-only">Add Step</span>
														<PlusSignIcon className="size-6" />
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
								</TooltipProvider>
							</>
						) : null}
					</TabsList>
				</div>
				<TabsContent value="main" className="!my-0">
					<div
						className="relative w-full rounded-xl p-4 sm:p-10 border"
						style={{
							backgroundColor: eventConfig?.bgColor ? eventConfig.bgColor : '',
							boxShadow: eventConfig?.bgColor
								? `inset 0px 0px 10px 5px ${darkenHexColor(eventConfig.bgColor, 5)}`
								: '0px 0px 4px 2px rgba(0,0,0,.1)',
							borderColor: eventConfig?.bgColor
								? shiftHexColor(eventConfig.bgColor, 50)
								: '',
						}}
					>
						<div className="flex items-center justify-end gap-x-3 w-fit absolute top-3 right-3">
							<Tooltip>
								<TooltipTrigger asChild>
									<Link
										to={`/events/p/${event.id}`}
										variant={'default'}
										size="icon"
										className="p-0 focus:outline-none text-xs shrink-0"
										target="_blank"
									>
										<span className="sr-only">Preview event page</span>
										<EyeIcon className="size-4" />
									</Link>
								</TooltipTrigger>
								<TooltipContent>Preview event page</TooltipContent>
							</Tooltip>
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
				{form && currentTab?.split('_')[0] === 'step' ? (
					<div
						className="relative w-full rounded-xl p-4 sm:p-10 border"
						style={{
							backgroundColor: eventConfig?.bgColor ? eventConfig.bgColor : '',
							boxShadow: eventConfig?.bgColor
								? `inset 0px 0px 10px 5px ${darkenHexColor(eventConfig.bgColor, 5)}`
								: '0px 0px 4px 2px rgba(0,0,0,.1)',
							borderColor: eventConfig?.bgColor
								? shiftHexColor(eventConfig.bgColor, 50)
								: '',
						}}
					>
						<div className="flex items-center justify-end gap-x-3 w-fit absolute top-3 right-3">
							<Tooltip>
								<TooltipTrigger asChild>
									<Link
										to={`/events/p/${event.id}/register?step=${currentTab?.split('_')[1] ?? '1'}`}
										variant={'default'}
										size="icon"
										className="p-0 focus:outline-none text-xs shrink-0"
										target="_blank"
									>
										<span className="sr-only">Preview form step</span>
										<EyeIcon className="size-4" />
									</Link>
								</TooltipTrigger>
								<TooltipContent>Preview form step</TooltipContent>
							</Tooltip>
						</div>
						<RegistrationFormBuilder
							form={form}
							eventId={event.id}
							eventConfig={eventConfig}
						/>
					</div>
				) : null}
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
		</>
	)
}
