import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ViewIcon} from '@hugeicons/react'
import {Editor} from '@maily-to/core'
import {
	getVariableSuggestions,
	ImageUploadExtension,
	VariableExtension,
} from '@maily-to/core/extensions'
import {Maily} from '@maily-to/render'
import {Channel, type Template} from '@prisma/client'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {useActionData} from '@remix-run/react'
import {type Editor as TiptapEditor} from '@tiptap/core'
import {useEffect, useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {ErrorList, Field, Form} from '~/components/forms'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import {Spinner} from '~/components/spinner'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import {Label} from '~/components/ui/label'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {Skeleton} from '~/components/ui/skeleton'
import {useIsPending} from '~/hooks/use-is-pending'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {SAMPLE_DATA} from '~/utils/events/campaigns/templates/schemas'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {uploadImage} from '~/utils/media/media.client'
import {cn} from '~/utils/misc/misc'

const TemplateSchema = z.object({
	name: z.string(),
	body: z.string(),
	rawBody: z.string(),
	channel: z.nativeEnum(Channel),
})

export const action = serverOnly$(
	async ({request, params}: ActionFunctionArgs) => {
		const templateId = params.id
		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {
			schema: TemplateSchema.transform((data, _ctx) => {
				const rawBody = JSON.parse(data.rawBody)
				const body = data.body.trim().replace(/\n/g, '')
				return {
					...data,
					body,
					rawBody: {...rawBody, html: body},
					id: templateId || '__new_template__',
				}
			}),
		})

		if (submission.status !== 'success') {
			return data({status: 'error', result: submission.reply()} as const, {
				status: submission.status === 'error' ? 400 : 200,
			})
		}

		const {id, ...templateData} = submission.value

		await prisma.template.upsert({
			where: {id},
			create: templateData,
			update: templateData,
		})
		return await redirectWithToast('/admin/templates', {
			status: 'success',
			title: 'Success',
			description: `Template ${id === '__new_template__' ? 'created' : 'updated'} successfully`,
		})
	},
)

export function TemplateForm({
	template,
}: {
	template?: Pick<Template, 'id' | 'body' | 'rawBody' | 'channel' | 'name'>
}) {
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(TemplateSchema),
		defaultValue: {
			name: template?.name,
			body: template?.body,
			rawBody: template?.rawBody ? JSON.stringify(template.rawBody) : undefined,
			channel: template?.channel ?? Channel.EMAIL,
		},
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateSchema})
		},
	})
	const channel = useInputControl(fields.channel)
	const body = useInputControl(fields.body)
	const rawBody = useInputControl(fields.rawBody)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const [editor, setEditor] = useState<TiptapEditor>()
	const [previewHtml, setPreviewHtml] = useState<string>()
	useEffect(() => {
		const maily = new Maily(JSON.parse(rawBody.value ?? '{}'))
		maily.setVariableValues(SAMPLE_DATA)
		maily.render().then(setPreviewHtml)
	}, [rawBody.value])

	return (
		<div className="grid grid-cols-1 lg:grid-cols-5">
			<Form
				{...getFormProps(form)}
				method="POST"
				className="flex flex-col gap-3 col-span-1 lg:col-start-2 lg:col-end-5 border p-6 rounded-xl"
			>
				<input {...getInputProps(fields.channel, {type: 'hidden'})} />
				<input {...getInputProps(fields.body, {type: 'hidden'})} />
				<input {...getInputProps(fields.rawBody, {type: 'hidden'})} />

				<div>
					<Field
						inputProps={{
							...getInputProps(fields.name, {type: 'text'}),
							placeholder: 'Invitation template',
						}}
						labelProps={{htmlFor: fields.name.id, children: 'Name'}}
						errors={fields.name.errors}
					/>
					<div className="flex flex-col items-start justify-start">
						<Label className="mb-2">Channel</Label>
						<Select value={channel.value} onValueChange={channel.change}>
							<SelectTrigger className="w-auto gap-1 min-w-[180px]">
								<SelectValue placeholder="Select a channel" />
							</SelectTrigger>
							<SelectContent>
								{Object.values(Channel).map(channel => (
									<SelectItem key={channel} value={channel}>
										{channel}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<InputErrorWrapper>
							{fields.channel.errorId ? (
								<ErrorList
									id={fields.channel.errorId}
									errors={fields.channel.errors}
								/>
							) : null}
						</InputErrorWrapper>
					</div>
				</div>
				<div>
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
								variables: Object.keys(SAMPLE_DATA).map(name => ({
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
					<InputErrorWrapper>
						{fields.body.errorId ? (
							<ErrorList id={fields.body.errorId} errors={fields.body.errors} />
						) : null}
					</InputErrorWrapper>
				</div>
				<div className="flex gap-3 justify-end">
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
								className="w-full h-full border rounded-lg"
								title="preview-html"
							/>
						</DialogContent>
					</Dialog>
					<Button disabled={isPending}>
						Save <Spinner active={isLoading} />
					</Button>
				</div>
			</Form>
		</div>
	)
}
