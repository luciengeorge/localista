import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {type Communication, type Template} from '@prisma/client'
import {useLoaderData} from '@remix-run/react'
import {format, getTime} from 'date-fns'
import {useCallback, useRef} from 'react'
import {renderToString} from 'react-dom/server'
import EmailEditor, {
	type EditorRef,
	type EmailEditorProps,
} from 'react-email-editor'
import {useDebouncedCallback} from 'use-debounce'
import {css} from '~/components/email_template_fieldset'
import {useHydrated} from '~/hooks/use_hydrated'
import {CommunicationSchema} from '~/routes/api+/communications+/$id'
import {type loader as campaignLoader} from '~/routes/events+/$id_+/_setup+/campaign'
import {formatAddress} from '~/utils/event_address'
import {getEventPublicUrl} from '~/utils/misc'
import {Mustache} from '~/utils/mustache'
import {Field, Form} from './forms'
import {Spinner} from './spinner'
import {Button, buttonVariants} from './ui/button'
import {Dialog, DialogContent, DialogTrigger} from './ui/dialog'

export function EditGuestCommunicationForm({
	communication,
}: {
	communication: Pick<
		Communication,
		'id' | 'body' | 'rawBody' | 'subject' | 'previewText'
	> & {template: Pick<Template, 'body' | 'rawBody' | 'subject' | 'previewText'>}
}) {
	const {event, user, selectedGuest} = useLoaderData<typeof campaignLoader>()
	const emailEditorRef = useRef<EditorRef>(null)
	const hydrated = useHydrated()
	const [form, fields] = useForm({
		constraint: getZodConstraint(CommunicationSchema),
		defaultValue: {
			body: communication.body || communication.template.body,
			rawBody:
				communication.rawBody || communication.template.rawBody
					? JSON.stringify(
							communication.rawBody || communication.template.rawBody,
						)
					: undefined,
			subject: communication.subject || communication.template.subject,
			previewText:
				communication.previewText || communication.template.previewText,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: CommunicationSchema})
		},
	})
	const body = useInputControl(fields.body)
	const rawBody = useInputControl(fields.rawBody)
	const exportHtml = useCallback(() => {
		const unlayer = emailEditorRef.current?.editor

		unlayer?.exportHtml(data => {
			const {html, design} = data
			body.change(html)
			rawBody.change(JSON.stringify({html, design}))
		})
	}, [body, rawBody])
	const designUpdatedCallback = useDebouncedCallback(exportHtml, 500)
	const onReady: EmailEditorProps['onReady'] = unlayer => {
		if (rawBody.value) {
			unlayer.loadDesign(JSON.parse(rawBody.value).design)
		}
		unlayer.addEventListener('design:updated', designUpdatedCallback)
		unlayer.registerCallback('previewHtml', function (params: any, done: any) {
			try {
				const html = Mustache.render(params.html, {
					firstName: selectedGuest?.contact?.firstName,
					lastName: selectedGuest?.contact?.lastName,
					eventName: event.title,
					eventDescription: event.description,
					eventLocation: event.address
						? formatAddress(event.address)
						: 'No location provided',
					eventLink: getEventPublicUrl(event.id, event.client.slug),
					eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
					eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
					eventStartTime: getTime(event.startDate),
					eventEndTime: getTime(event.endDate),
				})

				done({html})
			} catch {
				done({html: params.html})
			}
		})
	}
	return (
		<Dialog>
			<DialogTrigger className={buttonVariants({variant: 'default'})}>
				Edit guest template
			</DialogTrigger>
			<DialogContent className="max-w-screen-2xl max-h-full">
				<Form
					{...getFormProps(form)}
					method="POST"
					action={`/api/communications/${communication.id}`}
				>
					<input {...getInputProps(fields.body, {type: 'hidden'})} />
					<input {...getInputProps(fields.rawBody, {type: 'hidden'})} />
					<Field
						inputProps={{
							...getInputProps(fields.subject, {type: 'text'}),
							placeholder: 'Subject line',
						}}
						labelProps={{
							children: <span className="px-1">Subject</span>,
							htmlFor: fields.subject.id,
						}}
						labelWrapperClassName="px-1 flex"
						errors={fields.subject.errors}
					/>
					<Field
						inputProps={{
							...getInputProps(fields.previewText, {type: 'text'}),
							placeholder: 'Pre header',
						}}
						labelProps={{
							children: <span className="px-1">Preview text</span>,
							htmlFor: fields.previewText.id,
						}}
						labelWrapperClassName="px-1 flex"
						errors={fields.previewText.errors}
					/>
					{hydrated ? (
						<EmailEditor
							ref={emailEditorRef}
							onReady={onReady}
							minHeight="750px"
							options={{
								displayMode: 'email',
								user: {
									id: user.id,
								},
								projectId: 227009,
								editor: {
									autoSelectOnDrop: true,
								},
								features: {
									audit: true,
								},
								appearance: {
									theme: 'modern_light',
									loader: {
										html: renderToString(
											<Spinner
												active
												className="[&>path]:fill-primary size-6"
											/>,
										),
										css,
									},
								},
							}}
							style={{
								borderRadius: '16px',
								flexGrow: '1 !important',
								padding: '0 0.25rem',
							}}
						/>
					) : (
						<div className="flex items-center justify-center size-full">
							<Spinner active className="[&>path]:fill-primary size-20" />
						</div>
					)}
					<div className="flex items-center justify-end gap-2 my-4">
						<Button type="submit">Save</Button>
					</div>
				</Form>
			</DialogContent>
		</Dialog>
	)
}
