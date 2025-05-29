import XCrossIcon from "@/components/icons/xcross-icon";
import {useHydrated} from '@/hooks/use-hydrated'
import {useIsPending} from '@/hooks/use-is-pending'
import {type action as testEmailAction} from '@/routes/api+/emails+/test'
import type {
	TemplateContext,
	LoaderReturnType as TemplateLoaderReturnType,
} from '@/routes/events+/$id+/communication+/$slug'
import {CAMPAIGN_TEMPLATES} from '@/utils/communication/emails/schemas'
import {parseCustomFieldData} from '@/utils/custom-field/custom_field'
import {preserveTime} from '@/utils/date-time/timepicker'
import {
	SAMPLE_DATA,
	type TemplateFormSchema,
} from '@/utils/events/campaigns/templates/schemas'
import {formatAddress, getEventPublicUrl} from '@/utils/events/events'
import {uploadImage} from '@/utils/media/media.client'
import {cn, QR_CODE_URL} from '@/utils/misc/misc'
import {
	getInputProps,
	useInputControl,
	type FieldMetadata,
	type FormMetadata,
} from '@conform-to/react'
import {Alert01Icon, Link01Icon, LockedIcon} from '@hugeicons/react'
import {Editor} from '@maily-to/core'
import {
	getVariableSuggestions,
	ImageUploadExtension,
	VariableExtension,
} from '@maily-to/core/extensions'
import {
	Reference,
	Relativeness,
	Segmentation,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {type Editor as TiptapEditor} from '@tiptap/core'
import {camelCase, capitalCase} from 'change-case'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactElement,
} from 'react'
import {useFetcher} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {EmailPreviewDialog} from './email_preview'
import {QrCode} from './emails/qr_code'
import {SelectGuestsDialog} from './events/select-guests-dialog'
import {
	CalendarField,
	ErrorList,
	Field,
	type InputControlFieldProps,
} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Spinner} from './spinner'
import {TemplateVariables} from './template_variables'
import {Alert, AlertDescription, AlertTitle} from './ui/alert'
import {Button, buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'
import HintTooltip from './ui/hint-tooltip'
import {Label} from './ui/label'
import {Link} from './ui/link'
import {ScrollArea} from './ui/scroll-area'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'
import {Skeleton} from './ui/skeleton'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

export function EmailTemplateFieldset({
	fields,
	form,
	type: templateType,
	templateId,
	label,
	event,
	emailAccounts,
	locked,
	context,
}: {
	fields: ReturnType<
		FieldMetadata<z.infer<typeof TemplateFormSchema>>['getFieldset']
	>
	form: FormMetadata<z.infer<typeof TemplateFormSchema>>
	type: TemplateType
	label?: string
	templateId?: string
	event: TemplateLoaderReturnType['event']
	emailAccounts: TemplateLoaderReturnType['emailAccounts']
	locked?: boolean
	context: TemplateContext
}) {
	const csrfToken = useAuthenticityToken()
	const fetcher = useFetcher<typeof testEmailAction>()
	const [open, setOpen] = useState(false)
	const isHydrated = useHydrated()

	const [subject, setSubject] = useState(fields.subject.initialValue)
	const [previewText, setPreviewText] = useState(
		fields.previewText.initialValue,
	)
	const [editorKey, setEditorKey] = useState(0)
	function forceEditorRemount() {
		setEditorKey(prev => prev + 1)
	}
	const editorRef = useRef<TiptapEditor>()

	useEffect(() => {
		forceEditorRemount()
	}, [templateId])

	const body = useInputControl(fields.body)
	const rawBody = useInputControl(fields.rawBody)
	const emailAccountId = useInputControl(fields.emailAccountId)
	const timeRelation = useInputControl(fields.timeRelation)
	const segmentation = useInputControl(fields.segmentation)
	const relativeness = useInputControl(fields.relativeness)
	const reference = useInputControl(fields.reference)
	const sendAt = useInputControl(fields.sendAt)

	const isPending = fetcher.state !== 'idle'
	const isFormPending = useIsPending()
	const isFormLoading = useSpinDelay(isFormPending)
	const isLoading = useSpinDelay(isPending)
	const eventId = event.id

	const redirectTo = new URLSearchParams({
		redirectTo: `/events/${event.id}/communication/email?tab=${templateType}`,
	})
	const integrationsPath = [
		'/settings/integrations',
		redirectTo.toString(),
	].join('?')

	const sendTestEmail = useCallback(() => {
		const formData = new FormData()
		formData.append('csrf', csrfToken)
		formData.append('eventId', eventId)
		formData.append('emailAccountId', emailAccountId.value || '')
		formData.append('json', rawBody.value || '{}')
		if (subject) {
			formData.append('subject', subject)
		}
		if (previewText) {
			formData.append('previewText', previewText)
		}
		fetcher.submit(formData, {
			method: 'POST',
			action: '/api/emails/test',
			encType: 'multipart/form-data',
		})
	}, [
		csrfToken,
		eventId,
		fetcher,
		previewText,
		rawBody.value,
		subject,
		emailAccountId.value,
	])

	const variables = useMemo(() => {
		const startDate = toZonedTime(event.startDate, event.timezone)
		const endDate = toZonedTime(event.endDate, event.timezone)
		const imageUrl = event.image?.variants[0]?.url
		const data: {[key: string]: string | ReactElement} = {
			...SAMPLE_DATA,
			qrCode: <QrCode qrCodeUrl={QR_CODE_URL} />,
			eventName: event.title,
			...(imageUrl ? {eventImage: imageUrl} : {}),
			eventDescription: convert(event.description || ''),
			eventLocation: event.address
				? formatAddress(event.address)
				: 'No location provided',
			eventLink: getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
				externalUrl: event.externalLandingPageUrl,
			}),
			eventStartDate: format(startDate, 'EEEE, MMMM d, yyyy'),
			eventEndDate: format(endDate, 'EEEE, MMMM d, yyyy'),
			eventStartTime: format(startDate, 'hh:mm aaa'),
			eventEndTime: format(endDate, 'hh:mm aaa'),
		}
		for (const field of event.client.customFields) {
			data[camelCase(field.name)] =
				parseCustomFieldData(field)?.value?.toString() ??
				`[${camelCase(field.name)}]`
		}
		return data
	}, [
		event.address,
		event.client.customFields,
		event.client.slug,
		event.description,
		event.endDate,
		event.externalLandingPageUrl,
		event.id,
		event.image?.variants,
		event.startDate,
		event.timezone,
		event.title,
	])

	const onSelectedDate = useCallback(
		(
			selectedDate: Date | undefined,
			dateField: InputControlFieldProps<string>,
		) => {
			if (selectedDate) {
				const existingDate = dateField.value
					? new Date(dateField.value)
					: undefined

				const dateWithPreservedTime = preserveTime(
					selectedDate,
					existingDate,
					event.timezone,
				)
				dateField.change(dateWithPreservedTime?.toISOString())
			} else {
				dateField.change(undefined)
			}
		},
		[event.timezone],
	)

	return (
		<>
			<EmailPreviewDialog
				rawBody={rawBody.value}
				variables={
					Object.fromEntries(
						Object.entries(variables).filter(
							([_k, v]) => typeof v === 'string',
						),
					) as Record<string, string>
				}
			/>
			<div className="flex flex-col h-full">
				<ScrollArea className="bg-accent border rounded-lg p-4 h-px flex-grow">
					<div className="w-full h-px flex-grow relative z-10">
						{templateType === TemplateType.BLAST && fields.id.initialValue ? (
							<input {...getInputProps(fields.id, {type: 'hidden'})} />
						) : null}
						<input {...getInputProps(fields.type, {type: 'hidden'})} />
						<input {...getInputProps(fields.channel, {type: 'hidden'})} />
						<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
						<input
							{...getInputProps(fields.emailAccountId, {type: 'hidden'})}
							defaultValue={emailAccountId.value}
						/>
						<input
							{...getInputProps(fields.segmentation, {type: 'hidden'})}
							defaultValue={segmentation.value}
						/>
						<input
							{...getInputProps(fields.body, {type: 'hidden'})}
							defaultValue={body.value}
						/>
						<input
							{...getInputProps(fields.rawBody, {type: 'hidden'})}
							defaultValue={rawBody.value}
						/>
						<input
							{...getInputProps(fields.timeRelation, {type: 'hidden'})}
							defaultValue={timeRelation.value}
						/>
						<input
							{...getInputProps(fields.relativeness, {type: 'hidden'})}
							defaultValue={relativeness.value}
						/>
						<input
							{...getInputProps(fields.reference, {type: 'hidden'})}
							defaultValue={reference.value}
						/>

						<div className="flex flex-col">
							{label ? (
								<div className="flex items-center justify-between">
									<span className="text-xl font-semibold">{label}</span>
								</div>
							) : null}
							<TemplateVariables variables={variables} />
						</div>

						{CAMPAIGN_TEMPLATES.includes(templateType) ||
						templateType === TemplateType.BLAST ? (
							<div className="mt-3 border-b">
								{templateType === TemplateType.BLAST ? (
									<>
										<Label>Target Audience</Label>
										<Select
											value={segmentation.value ?? Segmentation.ALL}
											onValueChange={segmentation.change}
											disabled={locked}
										>
											<SelectTrigger className="w-max min-w-[180px] mt-2">
												<SelectValue placeholder="Select audience" />
											</SelectTrigger>
											<SelectContent>
												{Object.values(Segmentation).map(rel => (
													<SelectItem key={rel} value={rel}>
														{capitalCase(rel)}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
										<InputErrorWrapper>
											<ErrorList errors={fields.segmentation.errors} />
										</InputErrorWrapper>
										{segmentation.value === Segmentation.CUSTOM ? (
											<SelectGuestsDialog
												guestIdsField={fields.guestIds}
												eventId={eventId}
												form={form}
												fields={fields}
												locked={locked}
											/>
										) : null}
									</>
								) : null}
								<Label>Schedule email</Label>
								<div className="flex items-start flex-wrap gap-3">
									<div className="w-min">
										<Select
											value={relativeness.value}
											onValueChange={relativeness.change}
											disabled={locked}
										>
											<SelectTrigger className="w-max min-w-[180px] mt-2">
												<SelectValue placeholder="Select a time frame" />
											</SelectTrigger>
											<SelectContent>
												{Object.values(Relativeness).map(rel => (
													<SelectItem key={rel} value={rel}>
														{capitalCase(rel)}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
										<InputErrorWrapper>
											<ErrorList errors={fields.relativeness.errors} />
										</InputErrorWrapper>
									</div>
									{match(relativeness.value)
										.with(Relativeness.NOW, () => null)
										.with(Relativeness.IN, () => (
											<>
												<Field
													inputProps={{
														...getInputProps(fields.days, {
															type: 'number',
														}),
														placeholder: 'Days',
														disabled: locked,
													}}
													labelProps={{
														htmlFor: fields.days.id,
													}}
													inputWrapperClassName="px-1 mt-2 flex"
													suffix="days"
													errors={fields.days.errors}
													errorWrapperClassName="p-0 min-h-0"
												/>
												<div className="mt-2">
													<Select
														value={timeRelation.value}
														onValueChange={timeRelation.change}
														disabled={locked}
													>
														<SelectTrigger className="w-max min-w-[180px]">
															<SelectValue placeholder="Select time relation" />
														</SelectTrigger>
														<SelectContent>
															{Object.values(TimeRelation).map(timeRelation => (
																<SelectItem
																	key={timeRelation}
																	value={timeRelation}
																>
																	{capitalCase(timeRelation)}
																</SelectItem>
															))}
														</SelectContent>
													</Select>

													<ErrorList errors={fields.timeRelation.errors} />
												</div>
												<div className="mt-2">
													<Select
														value={reference.value}
														onValueChange={reference.change}
														disabled={locked}
													>
														<SelectTrigger className="w-max min-w-[180px]">
															<SelectValue placeholder="Select reference" />
														</SelectTrigger>
														<SelectContent>
															{Object.values(Reference).map(reference => (
																<SelectItem key={reference} value={reference}>
																	{capitalCase(reference)}
																</SelectItem>
															))}
														</SelectContent>
													</Select>

													<ErrorList errors={fields.reference.errors} />
												</div>
											</>
										))
										.with(Relativeness.ON, () =>
											isHydrated ? (
												<>
													<CalendarField
														inputProps={{
															...getInputProps(fields.sendAt, {type: 'hidden'}),
															defaultValue: sendAt.value,
															disabled: locked,
														}}
														calendarProps={{
															mode: 'single',
															selected: sendAt.value
																? toZonedTime(
																		new Date(sendAt.value),
																		event.timezone,
																	)
																: undefined,
															onSelect: date => {
																onSelectedDate(date, sendAt)
															},
															dateField: sendAt,
															timezone: event.timezone,
														}}
														labelProps={{
															htmlFor: fields.sendAt.id,
														}}
													/>
													<span className="h-9 flex items-center mt-2 text-muted-foreground">
														{event.timezone}
													</span>
												</>
											) : (
												<>
													<input
														{...getInputProps(fields.sendAt, {type: 'hidden'})}
														disabled
													/>
													<Skeleton className="w-40 h-9 mt-2" />
												</>
											),
										)
										.otherwise(() => null)}
								</div>
								{relativeness.value === Relativeness.ON &&
								fields.sendAt.errors ? (
									<ErrorList errors={fields.sendAt.errors} />
								) : null}
							</div>
						) : null}
						<div
							className={cn('grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 my-3')}
						>
							<div className="grid grid-cols-subgrid col-span-full justify-start align-baseline">
								<Label>
									From <abbr className="text-lg text-primary">*</abbr>
								</Label>
								{emailAccounts.length > 0 ? (
									<Select
										value={
											emailAccountId.value || fields.emailAccountId.initialValue
										}
										onValueChange={emailAccountId.change}
										disabled={locked}
									>
										<SelectTrigger className="w-full bg-accent/25 backdrop-blur-sm">
											<SelectValue placeholder="Select an email account" />
										</SelectTrigger>
										<SelectContent>
											{emailAccounts.map(account => (
												<SelectItem key={account.id} value={account.id}>
													{`${capitalCase(account.user.firstName)} ${capitalCase(account.user.lastName)} <${account.email}>`}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								) : (
									<Alert variant="warning">
										<Alert01Icon />
										<AlertTitle>No valid email accounts connected</AlertTitle>
										<AlertDescription>
											Please connect an email account to send emails
										</AlertDescription>
									</Alert>
								)}
								<InputErrorWrapper>
									<ErrorList errors={fields.emailAccountId.errors} />
								</InputErrorWrapper>
							</div>
							<Field
								inputProps={{
									...getInputProps(fields.subject, {
										type: 'text',
									}),
									className:
										'bg-white focus:bg-accent border-0 focus:border shadow-none',
									placeholder: 'Subject line',
									value: subject,
									onChange: e => setSubject(e.target.value),
									disabled: locked,
								}}
								labelProps={{
									children: 'Subject',
									htmlFor: fields.subject.id,
								}}
								className="grid grid-cols-subgrid col-span-full gap-x-3 justify-start align-baseline mb-1"
								labelWrapperClassName="flex items-baseline"
								inputWrapperClassName="flex mt-0"
								errorWrapperClassName="!min-h-0 !p-0"
								errors={fields.subject.errors}
							/>
							<Field
								inputProps={{
									...getInputProps(fields.previewText, {
										type: 'text',
									}),
									className:
										'bg-white focus:bg-accent border-0 focus:border shadow-none',
									placeholder: 'Preview text',
									onChange: e => setPreviewText(e.target.value),
									value: previewText,
									disabled: locked,
								}}
								labelProps={{
									children: 'Preview text',
									htmlFor: fields.previewText.id,
								}}
								suffix={
									<HintTooltip
										text={
											'Preview text is a short summary that appears next to the subject line in your inbox, giving you a quick glimpse of what the email is about before opening it.'
										}
									/>
								}
								className="grid grid-cols-subgrid col-span-full gap-3 justify-start align-baseline border-t border-b py-2"
								labelWrapperClassName="flex items-baseline"
								inputWrapperClassName="flex mt-0"
								errors={fields.previewText.errors}
								errorWrapperClassName="!min-h-0 !p-0"
							/>
						</div>
						<Editor
							key={`editor-${editorKey}`}
							contentJson={JSON.parse(
								rawBody.value ??
									JSON.stringify({
										type: 'doc',
										content: [
											{
												type: 'paragraph',
												content: [],
											},
										],
									}),
							)}
							onCreate={editor => {
								editorRef.current = editor
							}}
							onUpdate={editor => {
								if (!editorRef.current || locked) return
								body.change(editor?.getHTML() ?? '')
								rawBody.change(JSON.stringify(editor?.getJSON() ?? {}))
							}}
							config={{
								hasMenuBar: false,
								wrapClassName:
									'w-full min-h-20 [&>div]:h-full [&>div]:border-0 [&>div]:px-0',
								bodyClassName: '[&_img]:!object-contain [&_img]:!object-center',
								contentClassName:
									'[&_img]:!object-contain [&_img]:!object-center',
							}}
							editable={!locked}
							extensions={[
								VariableExtension.configure({
									suggestion: getVariableSuggestions('@'),
									variables: Object.keys(variables).map(name => ({
										name,
										required: false,
									})),
								}),
								ImageUploadExtension.configure({
									onImageUpload: async file => {
										const url = await uploadImage(file)
										return url ?? ''
									},
								}),
							]}
						/>
						{!editorRef.current ? (
							<Skeleton className="w-full h-20 mt-4" />
						) : null}
						{form.errors?.length ? <ErrorList errors={form.errors} /> : null}
					</div>
				</ScrollArea>
				<div className="mt-3 flex gap-3 justify-end">
					{locked ? (
						<LockedIcon className="size-6 text-muted-foreground" />
					) : (
						<>
							{templateId ? (
								<>
									<Button
										type="button"
										variant="link-destructive"
										onClick={() => setOpen(true)}
									>
										<XCrossIcon className="size-4" /> Remove{' '}
										{context === 'automated' ? 'automated' : 'campaign'} email
									</Button>
									<ConfirmDeleteDialog
										id={templateId}
										resource="template"
										action="delete"
										path={`/api/templates/${templateId}`}
										open={open}
										setOpen={setOpen}
										reloadDocument
									/>
								</>
							) : null}
							{templateType === TemplateType.BLAST ? (
								<Button
									type="submit"
									disabled={isFormPending}
									name="intent"
									value="save"
									variant="ghost"
								>
									save for later
									<Spinner active={isFormLoading} className="text-primary" />
								</Button>
							) : null}
							{emailAccounts.length === 0 ? (
								<>
									<Link
										to={integrationsPath}
										className={cn(
											buttonVariants({variant: 'default'}),
											'flex gap-3',
										)}
									>
										Connect an email account
										<Link01Icon className="size-4" />
									</Link>
								</>
							) : (
								<Tooltip>
									<TooltipTrigger asChild>
										<Button
											type="button"
											variant="default"
											onClick={sendTestEmail}
											disabled={isPending || !emailAccountId.value}
										>
											Send test email
											<Spinner
												active={isLoading}
												className="text-secondary size-4"
											/>
										</Button>
									</TooltipTrigger>
									<TooltipContent hidden={!!emailAccountId.value}>
										Select an email account to send a test email
									</TooltipContent>
								</Tooltip>
							)}
							{templateType === TemplateType.BLAST ? (
								<Dialog>
									<DialogTrigger asChild>
										<Button type="button">
											{relativeness.value === Relativeness.NOW
												? 'send'
												: 'schedule'}
										</Button>
									</DialogTrigger>
									<DialogContent>
										<DialogHeader>
											<DialogTitle>
												Are you sure you want to{' '}
												{relativeness.value === Relativeness.NOW
													? 'send'
													: 'schedule'}{' '}
												this email?
											</DialogTitle>
											<DialogDescription>
												You're about to send this email to your guests. This
												action cannot be undone.
											</DialogDescription>
										</DialogHeader>
										<DialogFooter>
											<DialogTrigger asChild>
												<Button type="button" variant="default">
													Cancel
												</Button>
											</DialogTrigger>
											<Button
												type="submit"
												form={form.id}
												disabled={isFormPending}
												name="intent"
												value={
													templateType === TemplateType.BLAST ? 'send' : 'save'
												}
											>
												{relativeness.value === Relativeness.NOW
													? 'Send'
													: 'Schedule'}{' '}
												<Spinner active={isFormLoading} />
											</Button>
										</DialogFooter>
									</DialogContent>
								</Dialog>
							) : (
								<Button
									type="submit"
									disabled={isFormPending}
									name="intent"
									value="save"
								>
									Save
									<Spinner active={isFormLoading} />
								</Button>
							)}
						</>
					)}
				</div>
			</div>
		</>
	)
}
