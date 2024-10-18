import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {Reference, Relativeness, TimeRelation} from '@prisma/client'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {format} from 'date-fns'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useSpinDelay} from 'spin-delay'
import {match} from 'ts-pattern'
import {type z} from 'zod'
import {useHydrated} from '~/hooks/use_hydrated'
import {type action as testEmailAction} from '~/routes/api+/emails+/test'
import {
	sampleData,
	type TemplateSchema,
	type loader as templateLoader,
	type action as templatesAction,
} from '~/routes/events+/$id_+/_setup+/templates+/$slug'
import {formatAddress} from '~/utils/event_address'
import {getEventPublicUrl} from '~/utils/misc'
import {templatesFetcherKey} from './email_templates'
import {ErrorList, Field} from './forms'
import {GrapejsEditor} from './grapejs_editor'
import {Label} from './label'
import {Spinner} from './spinner'
import {TemplateVariables} from './template_variables'
import {Button} from './ui/button'
import {DateTimePicker} from './ui/calendar'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export const css = `
  .animate-spin {animation: spin 1s linear infinite;}
  @keyframes spin {from {transform: rotate(0deg);} to {transform: rotate(360deg);}}
  .text-white {color: white;}
  .size-6 {width: 2rem;height: 2rem;}
  path {fill: #EA570C;}
  `

export function EmailTemplateFieldset({
	config,
}: {
	config: FieldMetadata<z.infer<typeof TemplateSchema>>
}) {
	const {event} = useLoaderData<typeof templateLoader>()
	const eventId = event.id
	const template = config.getFieldset()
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
	const label = template.type.initialValue
		? capitalCase(`${template.type.initialValue} template`)
		: capitalCase('template')

	const body = useInputControl(template.body)
	const timeRelation = useInputControl(template.timeRelation)
	const relativeness = useInputControl(template.relativeness)
	const reference = useInputControl(template.reference)
	const [subject, setSubject] = useState(template.subject.initialValue)
	const [previewText, setPreviewText] = useState(
		template.previewText.initialValue,
	)
	const hydrated = useHydrated()
	const ref = useRef<HTMLIFrameElement>(null)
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

	const adjustSize = useCallback(() => {
		if (!ref.current) return

		ref.current.style.height =
			ref.current.contentWindow?.document.documentElement.scrollHeight + 'px'
	}, [])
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

	useEffect(() => {
		adjustSize()
	}, [adjustSize])

	return (
		<fieldset {...getFieldsetProps(config)} className="grow">
			{template.id.initialValue ? (
				<input {...getInputProps(template.id, {type: 'hidden'})} />
			) : null}
			<input {...getInputProps(template.type, {type: 'hidden'})} />
			<input {...getInputProps(template.channel, {type: 'hidden'})} />
			<input {...getInputProps(template.eventId, {type: 'hidden'})} />
			<input {...getInputProps(template.body, {type: 'hidden'})} />
			<input {...getInputProps(template.rawBody, {type: 'hidden'})} />
			<input {...getInputProps(template.timeRelation, {type: 'hidden'})} />
			<input {...getInputProps(template.relativeness, {type: 'hidden'})} />
			<input {...getInputProps(template.reference, {type: 'hidden'})} />
			<input {...getInputProps(template.days, {type: 'hidden'})} />
			<input {...getInputProps(template.sendAt, {type: 'hidden'})} />

			<div className="flex flex-col">
				<span className="text-xl font-semibold">{label}</span>
				<TemplateVariables variables={sampleData} />
			</div>
			{hydrated ? (
				<>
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
								<div className="min-h-[32px] px-4 pb-3 pt-1">
									<ErrorList errors={template.relativeness.errors} />
								</div>
							</div>
							{match(relativeness.value)
								.with(Relativeness.NOW, () => null)
								.with(Relativeness.IN, () => (
									<>
										<Field
											inputProps={{
												...getInputProps(template.days, {
													type: 'number',
												}),
												placeholder: 'Days',
											}}
											labelProps={{
												htmlFor: template.days.id,
											}}
											labelWrapperClassName="px-1 mt-0 flex"
											suffix="days"
											errors={template.days.errors}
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
											<div className="min-h-[32px] px-4 pb-3 pt-1">
												<ErrorList errors={template.timeRelation.errors} />
											</div>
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
											<div className="min-h-[32px] px-4 pb-3 pt-1">
												<ErrorList errors={template.reference.errors} />
											</div>
										</div>
									</>
								))
								.with(Relativeness.ON, () => (
									<>
										<DateTimePicker
											startDate={template.sendAt}
											endDate={template.sendAt}
											isSingleDay={true}
										/>
										<span className="h-9 flex items-center">
											{event.timezone}
										</span>
									</>
								))
								.run()}
						</div>
					</div>

					<Field
						inputProps={{
							...getInputProps(template.subject, {
								type: 'text',
							}),
							placeholder: 'Subject line',
							onChange: e => setSubject(e.target.value),
						}}
						labelProps={{
							children: 'Subject',
							htmlFor: template.subject.id,
						}}
						labelWrapperClassName="flex"
						errors={template.subject.errors}
					/>
					<Field
						inputProps={{
							...getInputProps(template.previewText, {
								type: 'text',
							}),
							placeholder: 'Pre header',
							onChange: e => setPreviewText(e.target.value),
						}}
						labelProps={{
							children: 'Preview text',
							htmlFor: template.previewText.id,
						}}
						labelWrapperClassName="flex"
						errors={template.previewText.errors}
					/>

					<GrapejsEditor
						data={data}
						body={template.body}
						rawBody={template.rawBody}
					/>
					<div className="mt-3 flex gap-3 justify-end">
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
						<Button
							type="submit"
							disabled={isFormPending}
							className="flex items-center justify-center gap-3"
						>
							Save <Spinner active={isFormLoading} />
						</Button>
					</div>
				</>
			) : (
				<Spinner active className="[&>path]:fill-primary size-6" />
			)}
		</fieldset>
	)
}
