import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Editor} from '@maily-to/core'
import {
	ImageUploadExtension,
	VariableExtension,
	getVariableSuggestions,
} from '@maily-to/core/extensions'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {type Editor as TiptapEditor} from '@tiptap/core'
import {capitalCase} from 'change-case'
import {format} from 'date-fns'
import {convert} from 'html-to-text'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {
	CommunicationSchema,
	type action as editCommunicationAction,
} from '~/routes/api+/communications+/$id'
import {
	type LoaderReturnType,
	type loader as campaignLoader,
} from '~/routes/events+/$id+/communication+/summary.$guestId'
import {SAMPLE_DATA} from '~/utils/events/campaigns/templates/schemas'
import {formatAddress, getEventPublicUrl} from '~/utils/events/events'
import {uploadImage} from '~/utils/media/media.client'
import {Field} from './forms'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import HintTooltip from './ui/hint-tooltip'
import {Input} from './ui/input'
import {Label} from './ui/label'
import {Skeleton} from './ui/skeleton'

export function EditGuestCommunicationForm({
	communication,
}: {
	communication: LoaderReturnType['guest']['communications'][number]
}) {
	const {event, user, emailAccount} = useLoaderData<typeof campaignLoader>()
	const fetcher = useFetcher<typeof editCommunicationAction>({
		key: `edit-communication-${communication.id}`,
	})
	const [editor, setEditor] = useState<TiptapEditor>()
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
	const isSubmitting = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isSubmitting)
	const data = {
		...SAMPLE_DATA,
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

	return (
		<fetcher.Form
			{...getFormProps(form)}
			method="POST"
			action={`/api/communications/${communication.id}`}
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<input
				{...getInputProps(fields.body, {type: 'hidden'})}
				defaultValue={body.value}
			/>
			<input
				{...getInputProps(fields.rawBody, {type: 'hidden'})}
				defaultValue={rawBody.value}
			/>
			<div className="grid grid-cols-[auto_1fr]">
				<Field
					inputProps={{
						...getInputProps(fields.subject, {
							type: 'text',
						}),
						className: 'bg-white focus:bg-accent border-0 shadow-none',
						placeholder: 'Subject line',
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
				extensions={[
					VariableExtension.configure({
						suggestion: getVariableSuggestions('@'),
						variables: Object.keys(data).map(name => ({
							name,
							required: name === 'eventLink',
						})),
					}),
					ImageUploadExtension.configure({
						onImageUpload: async file => {
							const url = await uploadImage(file)
							return url ?? ''
						},
					}),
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
			/>
			{!editor ? <Skeleton className="w-full h-20 mt-4" /> : null}
			<div className="flex items-center justify-end gap-2 my-4">
				<Button type="submit" disabled={isSubmitting}>
					Save <Spinner className="size-4" active={isLoading} />
				</Button>
			</div>
		</fetcher.Form>
	)
}
