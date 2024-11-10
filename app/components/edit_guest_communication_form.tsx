import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {PencilEdit01Icon} from '@hugeicons/react'
import {type Communication, type Template} from '@prisma/client'
import {useLoaderData} from '@remix-run/react'
import {format} from 'date-fns'
import {CommunicationSchema} from '~/routes/api+/communications+/$id'
import {sampleData} from '~/routes/events+/$id_+/campaign+/$slug'
import {type loader as campaignLoader} from '~/routes/events+/$id_+/campaign_.summary'
import {formatAddress} from '~/utils/event_address'
import {cn, getEventPublicUrl} from '~/utils/misc'
import {Field, Form} from './forms'
import {GrapejsEditor} from './grapejs_editor'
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
	const {event} = useLoaderData<typeof campaignLoader>()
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
	const data = {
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
	}

	return (
		<Dialog>
			<DialogTrigger
				className={cn(
					buttonVariants({variant: 'default'}),
					'absolute top-0 right-0',
				)}
			>
				<span className="sr-only sm:not-sr-only">Edit guest template</span>
				<PencilEdit01Icon className="size-4 sm:hidden" />
			</DialogTrigger>
			<DialogContent className="max-w-screen-2xl max-h-full">
				<Form
					{...getFormProps(form)}
					method="POST"
					action={`/api/communications/${communication.id}`}
				>
					<input
						{...getInputProps(fields.body, {type: 'hidden'})}
						defaultValue={body.value}
					/>
					<input
						{...getInputProps(fields.rawBody, {type: 'hidden'})}
						defaultValue={rawBody.value}
					/>
					<Field
						inputProps={{
							...getInputProps(fields.subject, {type: 'text'}),
							placeholder: 'Subject line',
						}}
						labelProps={{
							children: <span className="px-1">Subject</span>,
							htmlFor: fields.subject.id,
						}}
						inputWrapperClassName="px-1 flex"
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
						inputWrapperClassName="px-1 flex"
						errors={fields.previewText.errors}
					/>
					<GrapejsEditor
						data={data}
						bodyValue={body.value}
						changeBodyValue={body.change}
						rawBodyValue={rawBody.value}
						changeRawBodyValue={rawBody.change}
					/>
					<div className="flex items-center justify-end gap-2 my-4">
						<Button type="submit">Save</Button>
					</div>
				</Form>
			</DialogContent>
		</Dialog>
	)
}
