import {
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {
	InformationCircleIcon,
	Link01Icon,
	QrCodeIcon,
	ViewIcon,
} from '@hugeicons/react'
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
import {capitalCase} from 'change-case'
import {format} from 'date-fns'
import {useCallback, useEffect, useMemo, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {type action as testEmailAction} from '~/routes/api+/emails+/test'
import {
	sampleData,
	type TemplateFormSchema,
	type loader as templateLoader,
	type action as templatesAction,
} from '~/routes/events+/$id+/campaign+/$slug'
import {formatAddress} from '~/utils/event_address'
import {cn, getEventPublicUrl} from '~/utils/misc'
import {QrPlaceholder} from '~/utils/tiptap/qrcode_extension'
import {templatesFetcherKey} from './email_template'
import {CalendarField, ErrorList, Field} from './forms'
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
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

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
	const {event, emailAccount, user} = useLoaderData<typeof templateLoader>()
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

	const data = useMemo(
		() => ({
			...sampleData,
			eventName: event.title,
			eventDescription: event.description || '',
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
		}),
		[
			event.address,
			event.client.slug,
			event.description,
			event.endDate,
			event.externalLandingPageUrl,
			event.id,
			event.startDate,
			event.title,
		],
	)
	useEffect(() => {
		const maily = new Maily(JSON.parse(rawBody.value ?? '{}'))
		maily.setVariableValues(data)
		maily.render().then(setPreviewHtml)
	}, [data, editor?.commands, rawBody.value])

	return (
		<div className="grow">
			<input {...getInputProps(fields.type, {type: 'hidden'})} />
			<input {...getInputProps(fields.channel, {type: 'hidden'})} />
			<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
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
								<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
									<ViewIcon
										className="h-6 w-6 text-primary-600"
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
								className="w-full h-full border rounded-lg"
								title="preview-html"
							/>
						</DialogContent>
					</Dialog>
				</div>
				<TemplateVariables variables={sampleData} />
			</div>

			<div className="mt-3">
				<Label>Schedule email</Label>
				<div className="flex items-start flex-wrap gap-3 mt-2">
					<div>
						<Select
							value={relativeness.value}
							onValueChange={relativeness.change}
						>
							<SelectTrigger className="w-max min-w-[180px]">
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
									inputProps={{
										...getInputProps(fields.sendAt, {type: 'hidden'}),
										defaultValue: sendAt.value,
									}}
									calendarProps={{
										mode: 'single',
										selected: sendAt.value ? new Date(sendAt.value) : undefined,
										onSelect: date => {
											sendAt.change(date ? date.toISOString() : undefined)
										},
										dateField: sendAt,
										timezone: event.timezone,
									}}
									labelProps={{
										htmlFor: fields.sendAt.id,
									}}
								/>
								<span className="h-9 flex items-center">{event.timezone}</span>
							</>
						))
						.otherwise(() => null)}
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
						className: 'bg-white focus:bg-accent border-0 shadow-none',
						placeholder: 'Subject line',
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
						value={`${capitalCase(user.firstName)} ${capitalCase(user.lastName)} <${emailAccount?.email || user.email}>`}
						disabled
						className="border-0"
					/>
				</div>

				<Field
					inputProps={{
						...getInputProps(fields.previewText, {
							type: 'text',
						}),
						className: 'bg-white focus:bg-accent border-0 shadow-none',
						placeholder: 'Preview text',
						onChange: e => setPreviewText(e.target.value),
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
				contentJson={JSON.parse(rawBody.value ?? '{}')}
				extensions={[
					DragHandle,
					QrPlaceholder.configure({
						initialData:
							'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIQAAACECAYAAABRRIOnAAAAAklEQVR4AewaftIAAAOWSURBVO3BO45rCRYDwcwD7X/LnGe0QesCglTVn2GE+YOZvxwz5Zgpx0w5ZsoxU46ZcsyUY6YcM+WYKcdMOWbKMVOOmXLMlBcfUvlNSXii8o4kNJWWhCcqLQlN5Tcl4RPHTDlmyjFTXnxZEr5J5RNJaCpPkvBEpSXhHUn4JpVvOmbKMVOOmfLih6m8IwnvUGlJaCpPVFoSmsoTlZaEd6i8Iwk/6Zgpx0w5ZsqL/3NJaCpPkvBfdsyUY6YcM+XFf4xKS0JTeZKEpvJEpSXh3+yYKcdMOWbKix+WhL+TyjtUWhKayjcl4Z/kmCnHTDlmyosvU/k7JaGptCQ0lZaEptKS0FTeofJPdsyUY6YcM8X8wb+YyieS8ETlSRL+S46ZcsyUY6a8+JBKS0JT+aYktCQ8UWlJaCo/SeWbkvCTjplyzJRjprz4YUl4ovIkCe9QaUl4RxKaSktCU3mShKbSkvAOlZaEbzpmyjFTjpny4kNJaCotCU2lJaGpNJWWhG9KwjtUniShqbxDpSXhiUpLwieOmXLMlGOmmD/4gEpLQlP5RBKayieS8JtUWhK+SaUl4RPHTDlmyjFTXnwoCU+S8AmVdyShqbxD5R1JaCrvUGlJaCq/6Zgpx0w5ZsqLD6n8pCQ8UfmESkvCO1SeJKGptCQ0lZaEptKS8E3HTDlmyjFTXnxZEprKkyQ0labSktCS8IkkvEPlSRKayhOVT6i0JHzimCnHTDlmyosfloQnKk+S8ESlJeEdKi0JTaUloal8UxKeJKGpfNMxU46ZcsyUFz9M5RMqLQlPVFoS3qHSkvAOlW9SaUloSfimY6YcM+WYKeYP/sVU3pGEJyotCU3lSRLeofIkCb/pmCnHTDlmyosPqfymJLQkPFFpKu9QaUloKk9UWhKeJKGpvCMJnzhmyjFTjpny4suS8E0qT1RaEloSmkpLwk9KwjtUWhKeqHzTMVOOmXLMlBc/TOUdSfhNKt+k8okkNJWWhJaEbzpmyjFTjpny4j9OpSWhqbQkPFFpSXii0pLQVJrKE5UnSfjEMVOOmXLMlBf/55LwjiQ0lZaEloQnSWgqT5LQVL7pmCnHTDlmyosfloSflIQnSXii0pLQVN6h0pLQVN6RhN90zJRjphwz5cWXqfwmlZaEJypPVJ4k4Tep/KZjphwz5Zgp5g9m/nLMlGOmHDPlmCnHTDlmyjFTjplyzJRjphwz5Zgpx0w5ZsoxU/4HswyJNGeJsZEAAAAASUVORK5CYII=',
					}),
				]}
				slashCommands={[
					{
						title: 'QR Code',
						description: 'Insert a QR code into the email',
						searchTerms: ['qr', 'code', 'qrcode'],
						icon: <QrCodeIcon className="size-4" />,
						command({editor}) {
							editor.commands.insertQrPlaceholder()
						},
					},
				]}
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
				variables={Object.keys(data).map(name => ({
					name,
					required: name === 'eventLink',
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
					<TooltipProvider>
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
					</TooltipProvider>
				)}
				<Button type="submit" disabled={isFormPending}>
					Save <Spinner active={isFormLoading} />
				</Button>
			</div>
		</div>
	)
}
