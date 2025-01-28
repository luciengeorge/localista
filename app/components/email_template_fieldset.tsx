import {
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {InformationCircleIcon, Link01Icon, ViewIcon} from '@hugeicons/react'
import {Editor} from '@maily-to/core'
import {Maily} from '@maily-to/render'
import {
	Reference,
	Relativeness,
	TimeRelation,
	type TemplateType,
} from '@prisma/client'
import {Link, useFetcher, useLoaderData} from '@remix-run/react'
import DragHandle from '@tiptap-pro/extension-drag-handle'
import {type Editor as TiptapEditor} from '@tiptap/core'
import {camelCase, capitalCase} from 'change-case'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {
	useCallback,
	useEffect,
	useMemo,
	useState,
	type ReactElement,
} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {useHydrated} from '~/hooks/use_hydrated'
import {type action as testEmailAction} from '~/routes/api+/emails+/test'
import {
	sampleData,
	type TemplateFormSchema,
	type loader as templateLoader,
	type action as templatesAction,
} from '~/routes/events+/$id+/campaign+/$slug'
import {parseCustomFieldData} from '~/utils/custom_field/custom_field'
import {formatAddress} from '~/utils/event_address'
import {cn, getEventPublicUrl, QR_CODE_URL} from '~/utils/misc'
import {preserveTime} from '~/utils/timepicker'
import {templatesFetcherKey} from './email_template'
import {QrCode} from './emails/qr_code'
import {
	CalendarField,
	ErrorList,
	Field,
	type InputControlFieldProps,
} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Label} from './label'
import {Spinner} from './spinner'
import {TemplateVariables} from './template_variables'
import {Button, buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'
import {Input} from './ui/input'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'
import {Skeleton} from './ui/skeleton'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

export const css = `
  .animate-spin {animation: spin 1s linear infinite;}
  @keyframes spin {from {transform: rotate(0deg);} to {transform: rotate(360deg);}}
  .text-white {color: white;}
  .size-6 {width: 2rem;height: 2rem;}
  path {fill: #EA570C;}
  `

export function EmailTemplateFieldset({
	fields,
	type,
}: {
	fields: ReturnType<
		FieldMetadata<z.infer<typeof TemplateFormSchema>>['getFieldset']
	>
	type: TemplateType
}) {
	const {event, emailAccount} = useLoaderData<typeof templateLoader>()
	const eventId = event.id
	const csrfToken = useAuthenticityToken()
	const fetcher = useFetcher<typeof testEmailAction>()
	const formFetcher = useFetcher<typeof templatesAction>({
		key: templatesFetcherKey,
	})
	const isPending = fetcher.state !== 'idle'
	const isFormPending = formFetcher.state !== 'idle'
	const isFormLoading = useSpinDelay(isFormPending)
	const isLoading = useSpinDelay(isPending)
	const label = fields.type.initialValue
		? capitalCase(`${fields.type.initialValue} template`)
		: capitalCase('template')
	const redirectTo = new URLSearchParams({
		redirectTo: `/events/${event.id}/campaign/email?tab=${type}`,
	})
	const settingsPath = ['/settings', redirectTo.toString()].join('?')
	const isHydrated = useHydrated()
	const body = useInputControl(fields.body)
	const rawBody = useInputControl(fields.rawBody)
	const timeRelation = useInputControl(fields.timeRelation)
	const relativeness = useInputControl(fields.relativeness)
	const reference = useInputControl(fields.reference)
	const sendAt = useInputControl(fields.sendAt)
	const [subject, setSubject] = useState(fields.subject.initialValue)
	const [previewText, setPreviewText] = useState(
		fields.previewText.initialValue,
	)
	const [previewHtml, setPreviewHtml] = useState<string>()
	const [editor, setEditor] = useState<TiptapEditor>()
	const sendTestEmail = useCallback(() => {
		const formData = new FormData()
		formData.append('csrf', csrfToken)
		formData.append('eventId', eventId)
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
	}, [csrfToken, eventId, fetcher, previewText, rawBody.value, subject])

	const variables = useMemo(() => {
		const data: {[key: string]: string | ReactElement} = {
			...sampleData,
			qrCode: <QrCode qrCodeUrl={QR_CODE_URL} />,
			eventName: event.title,
			eventDescription: convert(event.description || ''),
			eventLocation: event.address
				? formatAddress(event.address)
				: 'No location provided',
			eventLink: getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
				externalUrl: event.externalLandingPageUrl,
			}),
			eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
			eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
			eventStartTime: format(event.startDate, 'hh:mm aaa'),
			eventEndTime: format(event.endDate, 'hh:mm aaa'),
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
		event.startDate,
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

	useEffect(() => {
		const maily = new Maily(JSON.parse(rawBody.value ?? '{}'))
		// @ts-expect-error
		maily.setVariableValues(variables)
		maily.render().then(setPreviewHtml)
	}, [variables, editor?.commands, rawBody.value])

	return (
		<div className="grow">
			<input {...getInputProps(fields.type, {type: 'hidden'})} />
			<input {...getInputProps(fields.channel, {type: 'hidden'})} />
			<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
			<input
				{...getInputProps(fields.body, {type: 'hidden'})}
				value={body.value}
			/>
			<input
				{...getInputProps(fields.rawBody, {type: 'hidden'})}
				value={rawBody.value}
			/>
			<input
				{...getInputProps(fields.timeRelation, {type: 'hidden'})}
				value={timeRelation.value}
			/>
			<input
				{...getInputProps(fields.relativeness, {type: 'hidden'})}
				value={relativeness.value}
			/>
			<input
				{...getInputProps(fields.reference, {type: 'hidden'})}
				value={reference.value}
			/>
			<input {...getInputProps(fields.days, {type: 'hidden'})} />

			<div className="flex flex-col">
				<div className="flex items-center justify-between">
					<span className="text-xl font-semibold">{label}</span>
					<Dialog>
						<DialogTrigger className={cn(buttonVariants({variant: 'ghost'}))}>
							preview <ViewIcon />
						</DialogTrigger>
						<DialogContent className="max-w-screen-md">
							<div className="sm:flex sm:items-center">
								<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
									<ViewIcon
										className="size-6 text-primary"
										aria-hidden="true"
									/>
								</div>
								<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
									<DialogHeader>
										<DialogTitle>Preview email template</DialogTitle>
										<DialogDescription>
											Preview your email template to see how it looks in your
											inbox.
										</DialogDescription>
									</DialogHeader>
								</div>
							</div>
							<iframe
								srcDoc={previewHtml}
								className="w-full h-full border rounded-lg min-h-[500px]"
								title="preview-html"
							/>
						</DialogContent>
					</Dialog>
				</div>
				<TemplateVariables variables={variables} />
			</div>

			<div className="mt-3">
				<Label>Schedule email</Label>
				<div className="flex items-start flex-wrap gap-3 mt-2">
					{isHydrated ? (
						<>
							<div>
								<Select
									value={relativeness.value}
									onValueChange={relativeness.change}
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
											}}
											labelProps={{
												htmlFor: fields.days.id,
											}}
											inputWrapperClassName="px-1 mt-0 flex"
											suffix="days"
											errors={fields.days.errors}
										/>
										<div>
											<Select
												value={timeRelation.value}
												onValueChange={timeRelation.change}
											>
												<SelectTrigger className="w-max min-w-[180px]">
													<SelectValue placeholder="Select time relation" />
												</SelectTrigger>
												<SelectContent>
													{Object.values(TimeRelation).map(timeRelation => (
														<SelectItem key={timeRelation} value={timeRelation}>
															{capitalCase(timeRelation)}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
											<InputErrorWrapper>
												<ErrorList errors={fields.timeRelation.errors} />
											</InputErrorWrapper>
										</div>
										<div>
											<Select
												value={reference.value}
												onValueChange={reference.change}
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
											<InputErrorWrapper>
												<ErrorList errors={fields.reference.errors} />
											</InputErrorWrapper>
										</div>
									</>
								))
								.with(Relativeness.ON, () => (
									<>
										<CalendarField
											calendarProps={{
												mode: 'single',
												selected: sendAt.value
													? toZonedTime(new Date(sendAt.value), event.timezone)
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
								))
								.otherwise(() => null)}
						</>
					) : (
						<Skeleton className="w-full h-9" />
					)}
				</div>
				{relativeness.value === Relativeness.ON && fields.sendAt.errors ? (
					<ErrorList errors={fields.sendAt.errors} />
				) : null}
			</div>
			<div className="grid grid-cols-[auto_1fr]">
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

				<div className="grid grid-cols-subgrid col-span-full gap-3 justify-start align-baseline">
					<Label>
						From <abbr className="text-lg text-primary">*</abbr>
					</Label>
					<Input
						type="text"
						value={
							emailAccount
								? `${capitalCase(emailAccount.user.firstName)} ${capitalCase(emailAccount.user.lastName)} <${emailAccount.email}>`
								: 'Please connect an email account'
						}
						disabled
						className="border-0"
					/>
				</div>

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
					}}
					labelProps={{
						children: 'Preview text',
						htmlFor: fields.previewText.id,
					}}
					suffix={
						<Tooltip>
							<TooltipTrigger asChild>
								<InformationCircleIcon className="size-4" />
							</TooltipTrigger>
							<TooltipContent className="max-w-64">
								Preview text is a short summary that appears next to the subject
								line in your inbox, giving you a quick glimpse of what the email
								is about before opening it.
							</TooltipContent>
						</Tooltip>
					}
					className="grid grid-cols-subgrid col-span-full gap-3 justify-start align-baseline border-t border-b py-2"
					labelWrapperClassName="flex items-baseline"
					inputWrapperClassName="flex mt-0"
					errors={fields.previewText.errors}
					errorWrapperClassName="!min-h-0 !p-0"
				/>
			</div>
			<Editor
				contentJson={JSON.parse(
					rawBody.value ?? JSON.stringify({type: 'doc', content: {}}),
				)}
				extensions={[DragHandle]}
				onCreate={setEditor}
				onUpdate={editor => {
					body.change(editor?.getHTML() ?? '')
					rawBody.change(JSON.stringify(editor?.getJSON() ?? {}))
				}}
				config={{
					hasMenuBar: false,
					wrapClassName:
						'w-full min-h-20 [&>div]:h-full [&>div]:border-0 [&>div]:px-0',
				}}
				variables={Object.keys(variables).map(name => ({
					name,
					required: false,
				}))}
			/>
			{!editor ? <Skeleton className="w-full h-20 mt-4" /> : null}

			<div className="mt-3 flex gap-3 justify-end">
				{emailAccount?.id ? (
					<Button
						type="button"
						variant="default"
						onClick={sendTestEmail}
						disabled={isPending}
					>
						<span>Send test email</span>
						<Spinner
							active={isLoading}
							className="[&>path]:fill-gray-400 size-4"
						/>
					</Button>
				) : (
					<Tooltip>
						<TooltipTrigger asChild>
							<Link
								to={settingsPath}
								className={cn(
									buttonVariants({variant: 'default'}),
									'flex gap-3',
								)}
							>
								Connect account <Link01Icon className="size-4" />
							</Link>
						</TooltipTrigger>
						<TooltipContent className="max-w-40 text-center">
							Connect an email account to send test emails
						</TooltipContent>
					</Tooltip>
				)}
				<Button type="submit" disabled={isFormPending}>
					Save <Spinner active={isFormLoading} />
				</Button>
			</div>
		</div>
	)
}
