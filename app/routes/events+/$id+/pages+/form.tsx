import {RegistrationFormBuilder} from '@/components/events/registration-form-builder/index.tsx'
import {ShareEventBanner} from '@/components/events/share-event-banner.tsx'
import {Field} from '@/components/forms'
import {Button, buttonVariants} from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher.ts'
import {type action as createStepAction} from '@/routes/api+/registration_forms+/$id.steps+/route.tsx'
import {requireUser} from '@/utils/auth/auth.server.ts'
import {prisma} from '@/utils/data/db.server.ts'
import {shiftHexColor} from '@/utils/misc/colors.ts'
import {cn} from '@/utils/misc/misc.ts'
import {invariantResponse} from '@epic-web/invariant'
import {BrushIcon, EyeIcon, PlusSignCircleIcon} from '@hugeicons/react'
import {useEffect, useRef, useState} from 'react'
import {Link} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {EventType} from '~/prisma/client'
import EventConfigForm from '../../p.$id+/__event_config_form.tsx'
import {type PreviewEventConfig} from '../../p.$id+/index.tsx'
import {type Route} from './+types/form.ts'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'Registration Form',
	actions: (data: LoaderReturnType) => [
		{
			to: `/events/${data.event.id}/edit`,
			label: 'edit event',
			variant: 'default',
		},
	],
}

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
			type: true,
			description: true,
			externalLandingPageUrl: true,
			client: {
				select: {
					slug: true,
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

	invariantResponse(event, 'Event not found', {status: 404})

	const customFields = await prisma.customField.findMany({
		where: {clientId},
	})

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
		client: event.client,
		form: event.form,
		customFields,
		recommendedFonts,
	}
}

export default function RegistrationForm({loaderData}: Route.ComponentProps) {
	const {event, client, form, customFields, recommendedFonts} = loaderData
	const [currentStep, setCurrentStep] = useState(1)
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)
	const ownedEvent = event.type === EventType.OWNED

	useEffect(() => {
		if (previewEventConfig) {
			setEventConfig(previewEventConfig)
		}
	}, [previewEventConfig])

	const [configFormOpen, setConfigFormOpen] = useState(false)
	const [createFormOpen, setCreateFormOpen] = useState(false)
	const createStepFetcher = useAsyncFetcher<typeof createStepAction>()
	const createStepFormRef = useRef<HTMLFormElement | null>(null)

	async function createStep() {
		if (createStepFetcher.state === 'idle' && createStepFormRef.current) {
			const data = await createStepFetcher.submit(createStepFormRef.current)
			if (data?.status === 'success') {
				setCreateFormOpen(false)
				setCurrentStep(data.stepNumber)
			}
		}
	}

	return (
		<div className="flex flex-col">
			<div className="mb-2">
				<h1 className="font-unbounded">Your Event Form</h1>
				<h2 className="text-base font-heading uppercase">
					Allow your guests to RSVP to your event
				</h2>
			</div>
			<ShareEventBanner
				title="Share this form"
				event={event}
				client={client}
				className="mb-2"
			/>
			<Tabs
				value={`${currentStep}`}
				onValueChange={step => setCurrentStep(Number(step))}
			>
				<div>
					<TabsList className="w-fit items-start">
						{ownedEvent && form ? (
							<>
								{form.steps.map(step => (
									<TabsTrigger
										key={`step-${step.number}-trigger`}
										value={`${step.number}`}
									>
										Form Step - {step.number}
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
				<TabsContent value={`${currentStep}`} className="my-0!">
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
								to={`/events/p/${event.id}/register`}
								className={cn(
									buttonVariants({variant: 'default'}),
									'flex items-center gap-2',
								)}
								target="_blank"
								rel="noreferrer"
							>
								Preview form
								<EyeIcon className="size-4" />
							</Link>
						</div>
						{form ? (
							<RegistrationFormBuilder
								form={form}
								formStepNumber={currentStep}
								setFormStepNumber={setCurrentStep}
								eventConfig={eventConfig}
								customFields={customFields}
							/>
						) : null}
					</div>
				</TabsContent>
			</Tabs>

			<EventConfigForm
				event={event}
				recommendedFonts={recommendedFonts}
				open={configFormOpen}
				setOpen={setConfigFormOpen}
				setPreviewEventConfig={setPreviewEventConfig}
			/>
		</div>
	)
}
