import {
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {Link01Icon} from '@hugeicons/react'
import {
	Reference,
	Relativeness,
	TimeRelation,
	type TemplateType,
} from '@prisma/client'
import {Link, useFetcher, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {format} from 'date-fns'
import {useCallback, useState} from 'react'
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
} from '~/routes/events+/$id_+/campaign+/$slug'
import {formatAddress} from '~/utils/event_address'
import {cn, getEventPublicUrl} from '~/utils/misc'
import {templatesFetcherKey} from './email_template'
import {ErrorList, Field} from './forms'
import {GrapejsEditor} from './grapejs_editor'
import {InputErrorWrapper} from './input_error_wrapper'
import {Label} from './label'
import {Spinner} from './spinner'
import {TemplateVariables} from './template_variables'
import {Button, buttonVariants} from './ui/button'
import {DateTimePicker} from './ui/calendar'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'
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
	const {event, emailAccount} = useLoaderData<typeof templateLoader>()
	const eventId = event.id
	const csrfToken = useAuthenticityToken()
	const fetcher = useFetcher<typeof testEmailAction>()
	const formFetcher = useFetcher<typeof templatesAction>({
		key: templatesFetcherKey,
	})
	const isPending =
		fetcher.state === 'loading' || fetcher.state === 'submitting'
	const isFormPending =
		formFetcher.state === 'loading' || formFetcher.state === 'submitting'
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
	const sendTestEmail = useCallback(() => {
		const formData = new FormData()
		formData.append('csrf', csrfToken)
		formData.append('eventId', eventId)
		formData.append('html', body.value || '')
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
	}, [body.value, csrfToken, eventId, fetcher, previewText, subject])

	const data = {
		...sampleData,
		eventName: event.title,
		eventDescription: event.description || '',
		eventLocation: event.address
			? formatAddress(event.address)
			: 'No location provided',
		eventLink: getEventPublicUrl(event.id, event.client.slug),
		eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
		eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
		eventStartTime: format(event.startDate, 'hh:mm aaa'),
		eventEndTime: format(event.endDate, 'hh:mm aaa'),
	}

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
			<input
				{...getInputProps(fields.sendAt, {type: 'hidden'})}
				defaultValue={sendAt.value}
			/>

			<div className="flex flex-col">
				<span className="text-xl font-semibold">{label}</span>
				<TemplateVariables variables={sampleData} />
			</div>

			<div className="mt-3">
				<Label>Schedule email</Label>
				<div className="flex items-start gap-3 mt-2">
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
									labelWrapperClassName="px-1 mt-0 flex"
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
								<DateTimePicker
									startDateValue={sendAt.value}
									changeStartDateValue={sendAt.change}
									startDate={fields.sendAt}
									endDate={fields.sendAt}
									endDateValue={sendAt.value}
									changeEndDateValue={sendAt.change}
									isSingleDay
								/>
								<span className="h-9 flex items-center">{event.timezone}</span>
							</>
						))
						.otherwise(() => null)}
				</div>
			</div>

			<Field
				inputProps={{
					...getInputProps(fields.subject, {
						type: 'text',
					}),
					placeholder: 'Subject line',
					onChange: e => setSubject(e.target.value),
					className: 'max-w-screen-sm',
				}}
				labelProps={{
					children: 'Subject',
					htmlFor: fields.subject.id,
				}}
				labelWrapperClassName="flex"
				errors={fields.subject.errors}
			/>
			<Field
				inputProps={{
					...getInputProps(fields.previewText, {
						type: 'text',
					}),
					placeholder: 'Pre header',
					onChange: e => setPreviewText(e.target.value),
					className: 'max-w-screen-sm',
				}}
				labelProps={{
					children: 'Preview text',
					htmlFor: fields.previewText.id,
				}}
				labelWrapperClassName="flex"
				errors={fields.previewText.errors}
			/>

			<GrapejsEditor
				data={data}
				bodyValue={body.value}
				changeBodyValue={body.change}
				rawBodyValue={rawBody.value}
				changeRawBodyValue={rawBody.change}
			/>

			<div className="mt-3 flex gap-3 justify-end">
				{emailAccount?.id ? (
					<Button
						type="button"
						variant="default"
						onClick={sendTestEmail}
						disabled={isPending}
						className="items-center gap-2"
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
				<Button
					type="submit"
					disabled={isFormPending}
					className="flex items-center justify-center gap-3"
				>
					Save <Spinner active={isFormLoading} />
				</Button>
			</div>
		</div>
	)
}
