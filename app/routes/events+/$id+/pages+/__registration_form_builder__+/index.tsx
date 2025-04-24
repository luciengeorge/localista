import {
	DndContext,
	DragOverlay,
	KeyboardSensor,
	PointerSensor,
	closestCenter,
	useSensor,
	useSensors,
	type DragEndEvent,
	type DragStartEvent,
} from '@dnd-kit/core'
import {
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
	Agreement03Icon,
	Cancel01Icon,
	Delete02Icon,
	LockedIcon,
	PencilEdit01Icon,
	PlusSignIcon,
	QuestionIcon,
	SquareArrowUpRightIcon,
} from '@hugeicons/react'
import {FieldType, type CustomField} from '@prisma/client'
import {useQueryState} from 'nuqs'
import {Fragment, useEffect, useRef, useState} from 'react'
import {
	AuthenticityTokenInput,
	useAuthenticityToken,
} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {CustomFieldFormDialog} from '~/components/custom_field_form_dialog'
import {EmptyState} from '~/components/empty-state'
import {Field, SwitchField} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import ArticleContainer from '~/components/ui/article-container'
import {Button} from '~/components/ui/button'
import {Dialog, DialogContent, DialogTitle} from '~/components/ui/dialog'
import {Link} from '~/components/ui/link'
import {Tabs, TabsContent} from '~/components/ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as updateConsentAction} from '~/routes/api+/registration_forms+/$id.consent.edit.tsx'
import {type action as deleteConsentAction} from '~/routes/api+/registration_forms+/$id.consent.tsx'
import {type action as updateStepAction} from '~/routes/api+/registration_forms+/$id.steps+/$stepId.edit.tsx'
import {type action as swapFieldsAction} from '~/routes/api+/registration_forms+/$id.steps+/$stepId.swap_fields'
import {type action as deleteStepAction} from '~/routes/api+/registration_forms+/$id.steps+/$stepId.tsx'
import {type action as updateFormAction} from '~/routes/api+/registration_forms+/$id.tsx'
import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {getEventConfigComponentProps} from '~/utils/events/event-config'
import {getContrastingColor, shiftHexColor} from '~/utils/misc/colors'
import {cn} from '~/utils/misc/misc'
import {type loader} from '../route'
import {RegistrationFormField} from './field'
import {FieldForm} from './field_form'
type LoaderReturnType = Awaited<ReturnType<typeof loader>>
type FormFieldType = NonNullable<
	LoaderReturnType['form']
>['steps'][number]['fields'][number]
type FormType = NonNullable<LoaderReturnType['form']>

function getRegistrationFormFieldProps({
	eventConfig,
	headerEventConfigProps,
	form,
	step,
	field,
	setEditField,
	contrastingTextColor,
}: {
	eventConfig?: {textColor?: string; bgColor?: string} | null
	headerEventConfigProps: {props: Record<string, unknown>}
	form: {id: string}
	step: {id: string}
	field: FormFieldType
	setEditField: (field: string) => void
	contrastingTextColor?: string
}) {
	return {
		id: field.id,
		key: field.id,
		inputProps: {
			style: {
				color: eventConfig?.textColor,
				backgroundColor: eventConfig?.bgColor
					? shiftHexColor(eventConfig.bgColor)
					: '',
				borderColor: eventConfig?.bgColor
					? shiftHexColor(eventConfig.bgColor, 50)
					: '',
			},
		},
		labelProps: {
			...headerEventConfigProps.props,
		},
		formId: form.id,
		stepId: step.id,
		field,
		setEditField,
		mode: 'edit' as const,
		color: contrastingTextColor,
		formBgColor: eventConfig?.bgColor,
	}
}

export default function RegistrationFormBuilder({
	form,
	eventConfig,
	customFields,
}: {
	form: FormType
	eventConfig?: PreviewEventConfig | null
	customFields: CustomField[]
}) {
	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	)
	const [activeId, setActiveId] = useState<string | null>(null)

	const [currentTab, setCurrentTab] = useQueryState('tab')
	const stepNumber = parseInt(currentTab?.split('_')[1] ?? '1')
	const [formStepId, setFormStepId] = useState<string | undefined>(
		form.steps[0]?.id,
	)

	const [editField, setEditField] = useState<string | null>(null)
	const formFields = form.steps.flatMap(step => step.fields)

	const [newCustomFieldDialogOpen, setNewCustomFieldDialogOpen] =
		useState(false)
	const [suggestedCustomFieldId, setSuggestedCustomFieldId] = useState<
		string | undefined
	>(undefined)

	async function setFormStep(step: number | null) {
		setCurrentTab(step ? `step_${step}` : null)
	}

	useEffect(() => {
		setFormStepId(
			form.steps.find(step => step.number === stepNumber)?.id ??
				form.steps[0]?.id,
		)
	}, [form, stepNumber])

	const csrf = useAuthenticityToken()

	const [updateFormOpen, setUpdateFormOpen] = useState(false)
	const updateFormFetcher = useAsyncFetcher<typeof updateFormAction>()
	const updateFormFormRef = useRef<HTMLFormElement | null>(null)
	async function updateForm() {
		if (updateFormFetcher.state === 'idle' && updateFormFormRef.current) {
			const data = await updateFormFetcher.submit(updateFormFormRef.current)
			if (data?.status === 'success') {
				setUpdateFormOpen(false)
			}
		}
	}

	const [updateConsentOpen, setUpdateConsentOpen] = useState(false)
	const updateConsentFetcher = useAsyncFetcher<typeof updateConsentAction>()
	const updateConsentFormRef = useRef<HTMLFormElement | null>(null)
	async function updateConsent() {
		if (updateConsentFetcher.state === 'idle' && updateConsentFormRef.current) {
			const data = await updateConsentFetcher.submit(
				updateConsentFormRef.current,
			)
			if (data?.status === 'success') {
				setUpdateConsentOpen(false)
			}
		}
	}

	const [updateMarketingConsentOpen, setUpdateMarketingConsentOpen] =
		useState(false)
	const updateMarketingConsentFetcher =
		useAsyncFetcher<typeof updateConsentAction>()
	const updateMarketingConsentFormRef = useRef<HTMLFormElement | null>(null)
	async function updateMarketingConsent() {
		if (
			updateMarketingConsentFetcher.state === 'idle' &&
			updateMarketingConsentFormRef.current
		) {
			const data = await updateMarketingConsentFetcher.submit(
				updateMarketingConsentFormRef.current,
			)
			if (data?.status === 'success') {
				setUpdateMarketingConsentOpen(false)
			}
		}
	}

	const deleteConsentFetcher = useAsyncFetcher<typeof deleteConsentAction>()
	async function deleteConsent() {
		if (deleteConsentFetcher.state === 'idle') {
			await deleteConsentFetcher.submit(
				{csrf},
				{
					action: `/api/registration_forms/${form.id}/consent`,
					method: 'POST',
				},
			)
		}
	}

	const deleteMarketingConsentFetcher =
		useAsyncFetcher<typeof deleteConsentAction>()
	async function deleteMarketingConsent() {
		if (deleteMarketingConsentFetcher.state === 'idle') {
			await deleteMarketingConsentFetcher.submit(
				{csrf},
				{
					action: `/api/registration_forms/${form.id}/marketingConsent`,
					method: 'POST',
				},
			)
		}
	}

	const [editFormId, setEditFormId] = useState<string | null>(null)
	const editStepFetcher = useAsyncFetcher<typeof updateStepAction>()
	const editStepFormRef = useRef<HTMLFormElement | null>(null)

	async function editStepSubmit(manualData?: {
		stepId: string
		title?: string
		subTitle?: string
	}) {
		if (editStepFetcher.state === 'idle') {
			let data
			if (manualData) {
				data = await editStepFetcher.submit(
					{...manualData, csrf},
					{
						action: `/api/registration_forms/${form.id}/steps/${manualData.stepId}/edit`,
						method: 'POST',
					},
				)
			} else {
				data = await editStepFetcher.submit(editStepFormRef.current)
			}
			if (data?.status === 'success') {
				setEditFormId(null)
			}
		}
	}

	const deleteStepFetcher = useAsyncFetcher<typeof deleteStepAction>()
	async function deleteStep(stepId: string) {
		if (deleteStepFetcher.state === 'idle') {
			const data = await deleteStepFetcher.submit(
				{csrf},
				{
					action: `/api/registration_forms/${form.id}/steps/${stepId}`,
					method: 'POST',
				},
			)
			if (stepNumber > 1 && data?.status === 'success')
				setFormStep(stepNumber - 1)
		}
	}

	const swapFieldsFetcher = useAsyncFetcher<typeof swapFieldsAction>()

	const handleDragStart = (event: DragStartEvent) => {
		setActiveId(event.active.id as string)
	}

	async function handleDragEnd(event: DragEndEvent) {
		setActiveId(null)
		const {active, over} = event

		const formStep = form.steps.find(step => step.id === formStepId)
		const sourceField = formStep?.fields.find(f => f.id === active.id)
		const targetField = formStep?.fields.find(f => f.id === over?.id)
		if (
			formStep &&
			sourceField &&
			targetField &&
			sourceField.id !== targetField.id
		) {
			await swapFieldsFetcher.submit(
				{csrf, sourceOrder: sourceField.order, targetOrder: targetField.order},
				{
					action: `/api/registration_forms/${form.id}/steps/${formStep.id}/swap_fields`,
					method: 'POST',
				},
			)
		}
	}

	const [createFieldOpen, setCreateFieldOpen] = useState(false)

	const titleEventConfigProps = getEventConfigComponentProps({
		type: 'title',
		eventConfig,
	})

	const headerEventConfigProps = getEventConfigComponentProps({
		type: 'header',
		eventConfig,
	})

	const buttonEventConfigProps = getEventConfigComponentProps({
		type: 'button',
		eventConfig,
	})

	const contrastingTextColor = eventConfig?.bgColor
		? getContrastingColor(eventConfig.bgColor, 'high')
		: undefined

	const isPending = updateFormFetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	return form ? (
		<>
			<Tabs
				value={stepNumber ? `${stepNumber}` : '1'}
				onValueChange={newValue =>
					setFormStep(newValue !== '1' ? parseInt(newValue) : null)
				}
				className="w-full flex flex-col items-center"
			>
				<ArticleContainer>
					{form.steps.map(step => (
						<Fragment key={`step-${step.id}`}>
							<Dialog
								open={editFormId === step.id}
								onOpenChange={open => {
									if (!open && editFormId === step.id) {
										setEditFormId(null)
									}
								}}
							>
								<DialogContent>
									<DialogTitle>Edit Step {step.number}</DialogTitle>
									<editStepFetcher.Form
										ref={editStepFormRef}
										action={`/api/registration_forms/${form.id}/steps/${step.id}/edit`}
										method="POST"
									>
										<AuthenticityTokenInput />
										<HoneypotInputs />
										<Field
											labelProps={{children: 'Title'}}
											inputProps={{
												name: 'title',
												defaultValue: step.title ?? '',
											}}
										/>
										<Field
											labelProps={{children: 'Sub-Title'}}
											inputProps={{
												name: 'subTitle',
												defaultValue: step.subTitle ?? '',
											}}
										/>
										<Button
											type="button"
											disabled={editStepFetcher.state !== 'idle'}
											onClick={() => editStepSubmit()}
										>
											Save
										</Button>
									</editStepFetcher.Form>
								</DialogContent>
							</Dialog>
							<TabsContent
								key={`step-${step.id}`}
								value={`${step.number}`}
								className="relative"
							>
								<div className="flex justify-between items-center flex-row-reverse">
									{step.number !== 1 ? (
										<ConfirmDialog
											variant="destructive"
											title="Delete this Step?"
											description="Are you sure you want to delete this step? This action
                                         is permanent and cannot be undone."
											onConfirm={() => deleteStep(step.id)}
										>
											<Button
												type="button"
												variant="link-destructive"
												className="hover:bg-secondary-100 flex items-center justify-center text-muted-foreground hover:text-destructive group focus:outline-hidden text-xs"
											>
												Remove Step
												<Delete02Icon className="size-4" />
											</Button>
										</ConfirmDialog>
									) : null}
									{step.title ? (
										<div className="flex items-center gap-x-3">
											<h1
												className={cn(
													titleEventConfigProps.className,
													'font-unbounded',
												)}
												{...titleEventConfigProps.props}
											>
												{step.title}
											</h1>
											<div className="flex items-center">
												<Tooltip>
													<TooltipTrigger asChild>
														<Button
															type="button"
															variant="ghost"
															size="icon"
															className={cn({
																'hover:bg-transparent hover:opacity-85':
																	eventConfig?.accentColor,
															})}
															onClick={() => setEditFormId(step.id)}
															style={{
																color: eventConfig?.accentColor ?? '',
															}}
														>
															<span className="sr-only">Change Title</span>
															<PencilEdit01Icon className="size-4" />
														</Button>
													</TooltipTrigger>
													<TooltipContent>Change title</TooltipContent>
												</Tooltip>
												<Tooltip>
													<TooltipTrigger asChild>
														<Button
															type="button"
															variant="link-destructive"
															size="icon"
															className={cn({
																'hover:bg-transparent hover:opacity-85':
																	eventConfig?.bgColor,
															})}
															onClick={() =>
																editStepSubmit({
																	stepId: step.id,
																	title: '',
																})
															}
															style={{
																color: contrastingTextColor ?? '',
															}}
														>
															<span className="sr-only">Remove Title</span>
															<Cancel01Icon className="size-4" />
														</Button>
													</TooltipTrigger>
													<TooltipContent>Remove title</TooltipContent>
												</Tooltip>
											</div>
										</div>
									) : (
										<div className="flex items-center gap-x-3">
											<h1
												className={cn(
													titleEventConfigProps.className,
													'text-muted-foreground font-unbounded opacity-25',
												)}
												{...titleEventConfigProps.props}
											>
												Title
											</h1>
											<Tooltip>
												<TooltipTrigger asChild>
													<Button
														type="button"
														variant="link"
														size="icon"
														className={cn(
															'text-muted-foreground hover:text-primary hover:bg-secondary-100',
															{
																'hover:bg-transparent hover:opacity-85':
																	eventConfig?.accentColor,
															},
														)}
														onClick={() => setEditFormId(step.id)}
														style={{
															color: eventConfig?.accentColor ?? '',
														}}
													>
														<span className="sr-only">Add Title</span>
														<PlusSignIcon className="size-4" />
													</Button>
												</TooltipTrigger>
												<TooltipContent>Add title</TooltipContent>
											</Tooltip>
										</div>
									)}
								</div>
								{step.subTitle ? (
									<div className="flex items-center gap-x-3">
										<p
											className="text-lg font-unbounded"
											{...titleEventConfigProps.props}
										>
											{step.subTitle}
										</p>
										<div className="flex items-center">
											<Tooltip>
												<TooltipTrigger asChild>
													<Button
														type="button"
														variant="link"
														size="icon"
														className={cn(
															'text-muted-foreground hover:text-primary hover:bg-secondary-100',
															{
																'hover:bg-transparent hover:opacity-85':
																	eventConfig?.accentColor,
															},
														)}
														onClick={() => setEditFormId(step.id)}
														style={{
															color: eventConfig?.accentColor ?? '',
														}}
													>
														<span className="sr-only">Change Sub-title</span>
														<PencilEdit01Icon className="size-4" />
													</Button>
												</TooltipTrigger>
												<TooltipContent>Change sub-title</TooltipContent>
											</Tooltip>
											<Tooltip>
												<TooltipTrigger asChild>
													<Button
														type="button"
														variant="link-destructive"
														size="icon"
														className={cn(
															'hover:bg-secondary-100 flex items-center justify-center text-muted-foreground hover:text-destructive group focus:outline-hidden text-xs',
															{
																'hover:bg-transparent hover:opacity-85':
																	eventConfig?.bgColor,
															},
														)}
														onClick={() =>
															editStepSubmit({
																stepId: step.id,
																subTitle: '',
															})
														}
														style={{
															color: contrastingTextColor ?? '',
														}}
														suppressHydrationWarning
													>
														<span className="sr-only">Remove Sub-Title</span>
														<Cancel01Icon className="size-4" />
													</Button>
												</TooltipTrigger>
												<TooltipContent>Remove sub-title</TooltipContent>
											</Tooltip>
										</div>
									</div>
								) : (
									<div className="flex items-center gap-x-3">
										<p
											className="text-lg text-muted-foreground font-unbounded opacity-25"
											{...titleEventConfigProps.props}
										>
											Sub-Title
										</p>
										<Tooltip>
											<TooltipTrigger asChild>
												<Button
													type="button"
													variant="ghost"
													size="icon"
													className={cn({
														'hover:bg-transparent hover:opacity-85':
															eventConfig?.accentColor,
													})}
													onClick={() => setEditFormId(step.id)}
													style={{
														color: eventConfig?.accentColor ?? '',
													}}
												>
													<span className="sr-only">Add Sub-Title</span>
													<PlusSignIcon className="size-4" />
												</Button>
											</TooltipTrigger>
											<TooltipContent>Add sub-title</TooltipContent>
										</Tooltip>
									</div>
								)}
								<div className="flex flex-col gap-y-2 my-4 overflow-x-hidden">
									<DndContext
										onDragStart={handleDragStart}
										sensors={sensors}
										collisionDetection={closestCenter}
										onDragEnd={handleDragEnd}
									>
										<SortableContext
											items={step.fields}
											strategy={verticalListSortingStrategy}
										>
											{step.fields
												.sort((a, b) => a.order - b.order)
												.map(field => (
													<RegistrationFormField
														{...getRegistrationFormFieldProps({
															eventConfig,
															headerEventConfigProps,
															form,
															step,
															field,
															setEditField,
															contrastingTextColor,
														})}
														key={field.id}
													/>
												))}
										</SortableContext>
										<DragOverlay>
											{activeId && step.number === (stepNumber ?? 1) ? (
												<RegistrationFormField
													{...getRegistrationFormFieldProps({
														eventConfig,
														headerEventConfigProps,
														form,
														step,
														field: step.fields.find(
															field => field.id === activeId,
														)!,
														setEditField,
														contrastingTextColor,
													})}
												/>
											) : null}
										</DragOverlay>
									</DndContext>
									{step.fields.length === 0 ? (
										<EmptyState
											title="No questions added yet"
											description="Add a question to your form to get started"
											icons={[QuestionIcon]}
											action={{
												label: 'Add Question',
												onClick: () => setCreateFieldOpen(true),
												type: 'button',
											}}
										/>
									) : null}
									{step.number === form.steps.length ? (
										<>
											<div className="w-full flex items-center gap-x-3">
												<div
													className={cn(
														'flex items-center gap-x-3 h-9 w-full rounded-md px-3 py-1 text-sm shadow-sm bg-accent border',
														{'opacity-50': !form.marketingConsentUrl},
													)}
												>
													<div className="flex items-center gap-x-3">
														<div>
															<p className="relative flex items-center gap-x-1 font-semibold">
																<Agreement03Icon className="size-4" />
																Marketing Consent Box{' '}
																{form.marketingConsentRequired ? (
																	<abbr
																		title="required"
																		className="absolute top-0 right-0 translate-x-2 -translate-y-2 font-normal no-underline ml-1 text-primary text-lg"
																	>
																		*
																	</abbr>
																) : null}
															</p>
														</div>
														{form.marketingConsentUrl ? (
															<Tooltip>
																<TooltipTrigger asChild>
																	<Link
																		to={form.marketingConsentUrl}
																		target="_blank"
																		rel="noreferrer"
																	>
																		<SquareArrowUpRightIcon className="size-4" />
																	</Link>
																</TooltipTrigger>
																<TooltipContent>
																	View marketing consent URL
																</TooltipContent>
															</Tooltip>
														) : null}
													</div>
												</div>
												<div className="flex items-center gap-x-2">
													<Tooltip>
														<TooltipTrigger asChild>
															<Button
																type="button"
																variant="link"
																size="icon"
																className="hover:bg-secondary-100"
																onClick={() =>
																	setUpdateMarketingConsentOpen(true)
																}
															>
																<span className="sr-only">
																	{form.marketingConsentUrl ? 'Update' : 'Add'}{' '}
																	marketing consent box
																</span>
																{form.marketingConsentUrl ? (
																	<PencilEdit01Icon className="size-4" />
																) : (
																	<PlusSignIcon className="size-4" />
																)}
															</Button>
														</TooltipTrigger>
														<TooltipContent>
															{form.marketingConsentUrl ? 'Update' : 'Add'}{' '}
															marketing consent box
														</TooltipContent>
													</Tooltip>
													<div
														className={cn({
															'opacity-0 pointer-events-none touch-none':
																!form.marketingConsentUrl,
														})}
													>
														<Tooltip>
															<TooltipTrigger asChild>
																<Button
																	type="button"
																	variant="ghost-destructive"
																	size="icon"
																	className="hover:bg-destructive-100"
																	onClick={() => deleteMarketingConsent()}
																>
																	<span className="sr-only">
																		Remove marketing consent box
																	</span>
																	<Cancel01Icon className="size-4" />
																</Button>
															</TooltipTrigger>
															<TooltipContent>
																Remove marketing consent URL
															</TooltipContent>
														</Tooltip>
													</div>
												</div>
											</div>
											<div className="w-full flex items-center gap-x-3">
												<div
													className={cn(
														'flex items-center gap-x-3 h-9 w-full rounded-md px-3 py-1 text-sm shadow-sm bg-accent border',
														{'opacity-50': !form.termsConsentUrl},
													)}
												>
													<div className="flex items-center gap-x-3">
														<div>
															<p className="relative flex items-center gap-x-1 font-semibold">
																<Agreement03Icon className="size-4" />
																Terms & Conditions Box{' '}
																{form.termsConsentRequired ? (
																	<abbr
																		title="required"
																		className="absolute top-0 right-0 translate-x-2 -translate-y-2 font-normal no-underline ml-1 text-primary text-lg"
																	>
																		*
																	</abbr>
																) : null}
															</p>
														</div>
														{form.termsConsentUrl ? (
															<Tooltip>
																<TooltipTrigger asChild>
																	<Link
																		to={form.termsConsentUrl}
																		target="_blank"
																		rel="noreferrer"
																	>
																		<SquareArrowUpRightIcon className="size-4" />
																	</Link>
																</TooltipTrigger>
																<TooltipContent>
																	View T&C's consent URL
																</TooltipContent>
															</Tooltip>
														) : null}
													</div>
												</div>
												<div className="flex items-center gap-x-2">
													<Tooltip>
														<TooltipTrigger asChild>
															<Button
																type="button"
																variant="link"
																size="icon"
																className="hover:bg-secondary-100"
																onClick={() => setUpdateConsentOpen(true)}
															>
																<span className="sr-only">
																	{form.termsConsentUrl ? 'Update' : 'Add'}{' '}
																	T&C's consent box
																</span>
																{form.termsConsentUrl ? (
																	<PencilEdit01Icon className="size-4" />
																) : (
																	<PlusSignIcon className="size-4" />
																)}
															</Button>
														</TooltipTrigger>
														<TooltipContent>
															{form.termsConsentUrl ? 'Update' : 'Add'} T&C's
															consent box
														</TooltipContent>
													</Tooltip>
													<div
														className={cn({
															'opacity-0 pointer-events-none touch-none':
																!form.termsConsentUrl,
														})}
													>
														<Tooltip>
															<TooltipTrigger asChild>
																<Button
																	type="button"
																	variant="ghost-destructive"
																	size="icon"
																	className="hover:bg-destructive-100"
																	onClick={() => deleteConsent()}
																>
																	<span className="sr-only">
																		Remove T&C's consent box
																	</span>
																	<Cancel01Icon className="size-4" />
																</Button>
															</TooltipTrigger>
															<TooltipContent>
																Remove T&C's consent box
															</TooltipContent>
														</Tooltip>
													</div>
												</div>
											</div>

											<div className="w-full flex items-center gap-x-3">
												<Tooltip>
													<TooltipTrigger asChild>
														<Button
															type="button"
															className={cn(
																buttonEventConfigProps.className,
																'w-full',
															)}
															{...{
																...buttonEventConfigProps.props,
																style: {
																	...buttonEventConfigProps.props.style,
																	color: eventConfig?.btnColor
																		? getContrastingColor(
																				eventConfig.btnColor,
																				'very high',
																			)
																		: '',
																},
															}}
														>
															{form.submitButtonText ?? 'Submit'}
														</Button>
													</TooltipTrigger>
													<TooltipContent>
														This is a preview button
													</TooltipContent>
												</Tooltip>

												<div className="flex items-center gap-x-2">
													<Tooltip>
														<TooltipTrigger asChild>
															<Button
																type="button"
																variant="link"
																size="icon"
																className="hover:bg-secondary-100"
																onClick={() => setUpdateFormOpen(true)}
															>
																<span className="sr-only">
																	Change submit button text
																</span>
																<PencilEdit01Icon className="size-4" />
															</Button>
														</TooltipTrigger>
														<TooltipContent>
															Change submit button text
														</TooltipContent>
													</Tooltip>
													<Tooltip>
														<TooltipTrigger asChild>
															<Button
																type="button"
																variant="ghost"
																className="hover:bg-secondary-100"
																size="icon"
																disabled={true}
															>
																<span className="sr-only">Move is locked</span>
																<LockedIcon className="size-4" />
															</Button>
														</TooltipTrigger>
														<TooltipContent>
															Can't reposition the submit button
														</TooltipContent>
													</Tooltip>
												</div>
											</div>
										</>
									) : null}
									<Button
										type="button"
										variant="default"
										className="w-full mt-2"
										onClick={() => setCreateFieldOpen(true)}
									>
										Add Question
										<PlusSignIcon className="size-4 group-hover:text-primary transition-colors" />
									</Button>
								</div>
							</TabsContent>
						</Fragment>
					))}
					<CustomFieldFormDialog
						open={newCustomFieldDialogOpen}
						setOpen={setNewCustomFieldDialogOpen}
						onCancelSubmit={customFieldId => {
							setSuggestedCustomFieldId(customFieldId)
							setCreateFieldOpen(true)
						}}
					/>
					<FieldForm
						open={createFieldOpen || editField !== null}
						setOpen={open => {
							setCreateFieldOpen(open)
							if (!open) setEditField(null)
						}}
						suggestedCustomFieldId={suggestedCustomFieldId}
						clearSuggestedCustomFieldId={() =>
							setSuggestedCustomFieldId(undefined)
						}
						formId={form.id}
						formStepId={formStepId ?? ''}
						customFields={customFields}
						existingCustomFieldIds={formFields
							.filter(f => f.type === FieldType.CONTACTCUSTOM)
							.map(field => field.customFieldId!)}
						existingCoreFieldNames={formFields.map(field => field.name)}
						field={formFields.find(field => field.id === editField)}
						openNewcustomFieldForm={() => setNewCustomFieldDialogOpen(true)}
					/>
					<Dialog open={updateFormOpen} onOpenChange={setUpdateFormOpen}>
						<DialogContent>
							<DialogTitle>Edit Registration Form</DialogTitle>
							<updateFormFetcher.Form
								ref={updateFormFormRef}
								action={`/api/registration_forms/${form.id}`}
								method="POST"
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<Field
									labelProps={{children: 'Redirect To'}}
									inputProps={{
										name: 'redirectTo',
										defaultValue: form.redirectTo ?? '',
									}}
								/>
								<Field
									labelProps={{children: 'Submit Button Text'}}
									inputProps={{
										name: 'submitButtonText',
										defaultValue: form.submitButtonText ?? '',
									}}
								/>
								<Button type="button" disabled={isPending} onClick={updateForm}>
									Save <Spinner active={isLoading} className="size-4" />
								</Button>
							</updateFormFetcher.Form>
						</DialogContent>
					</Dialog>
					<Dialog open={updateConsentOpen} onOpenChange={setUpdateConsentOpen}>
						<DialogContent>
							<DialogTitle>
								{form.termsConsentUrl ? 'Update' : 'Add'} Terms & Conditions
								consent box
							</DialogTitle>
							<updateConsentFetcher.Form
								ref={updateConsentFormRef}
								action={`/api/registration_forms/${form.id}/consent/edit`}
								method="POST"
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<Field
									labelProps={{children: 'Consent url'}}
									inputProps={{
										name: 'termsConsentUrl',
										defaultValue: form.termsConsentUrl ?? '',
									}}
								/>
								<Field
									labelProps={{children: 'Consent text'}}
									inputProps={{
										name: 'termsConsentText',
										defaultValue: form.termsConsentText ?? '',
									}}
								/>
								<SwitchField
									labelProps={{children: 'Required'}}
									inputProps={{
										name: 'termsConsentRequired',
										defaultValue: form.termsConsentRequired ? 'on' : 'off',
									}}
								/>
								<Button
									type="button"
									disabled={isPending}
									onClick={updateConsent}
								>
									{form.termsConsentUrl ? 'Save' : 'Add'}{' '}
									<Spinner active={isLoading} className="size-4" />
								</Button>
							</updateConsentFetcher.Form>
						</DialogContent>
					</Dialog>
					<Dialog
						open={updateMarketingConsentOpen}
						onOpenChange={setUpdateMarketingConsentOpen}
					>
						<DialogContent>
							<DialogTitle>
								{form.marketingConsentUrl ? 'Update' : 'Add'} Marketing consent
								box
							</DialogTitle>
							<updateConsentFetcher.Form
								ref={updateMarketingConsentFormRef}
								action={`/api/registration_forms/${form.id}/marketingConsent/edit`}
								method="POST"
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<Field
									labelProps={{children: 'Consent url'}}
									inputProps={{
										name: 'marketingConsentUrl',
										defaultValue: form.marketingConsentUrl ?? '',
									}}
								/>
								<Field
									labelProps={{children: 'Consent text'}}
									inputProps={{
										name: 'marketingConsentText',
										defaultValue: form.marketingConsentText ?? '',
									}}
								/>
								<SwitchField
									labelProps={{children: 'Required'}}
									inputProps={{
										name: 'marketingConsentRequired',
										defaultValue: form.marketingConsentRequired ? 'on' : 'off',
									}}
								/>
								<Button
									type="button"
									disabled={isPending}
									onClick={updateMarketingConsent}
								>
									{form.marketingConsentUrl ? 'Save' : 'Add'}{' '}
									<Spinner active={isLoading} className="size-4" />
								</Button>
							</updateConsentFetcher.Form>
						</DialogContent>
					</Dialog>
				</ArticleContainer>
			</Tabs>
		</>
	) : null
}
