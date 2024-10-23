import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Channel, type Template} from '@prisma/client'
import {z} from 'zod'
import {ErrorList, Field, Form} from '~/components/forms'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'

import {data, type ActionFunctionArgs} from '@remix-run/node'
import {useActionData} from '@remix-run/react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only/macros'
import {GrapejsEditor} from '~/components/grapejs_editor'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import {Label} from '~/components/label'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {sampleData} from '~/routes/events+/$id_+/campaign+/$slug'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {useIsPending} from '~/utils/misc'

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
			schema: TemplateSchema.transform((data, ctx) => {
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
			channel: template?.channel,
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

	return (
		<Form {...getFormProps(form)} method="POST" className="flex flex-col gap-3">
			<input {...getInputProps(fields.channel, {type: 'hidden'})} />
			<input {...getInputProps(fields.body, {type: 'hidden'})} />
			<input {...getInputProps(fields.rawBody, {type: 'hidden'})} />

			<div>
				<Field
					inputProps={{
						...getInputProps(fields.name, {type: 'text'}),
						placeholder: 'Invitation template',
					}}
					className="max-w-screen-sm"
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
				<GrapejsEditor
					bodyValue={body.value}
					changeBodyValue={body.change}
					rawBodyValue={rawBody.value}
					changeRawBodyValue={rawBody.change}
					data={sampleData}
				/>
				<InputErrorWrapper>
					{fields.body.errorId ? (
						<ErrorList id={fields.body.errorId} errors={fields.body.errors} />
					) : null}
				</InputErrorWrapper>
			</div>
			<div className="flex flex-col items-end">
				<Button className="gap-3" disabled={isPending}>
					Save <Spinner active={isLoading} />
				</Button>
			</div>
		</Form>
	)
}
