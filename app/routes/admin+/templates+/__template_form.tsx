import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Channel, type Template} from '@prisma/client'
import {z} from 'zod'
import {ErrorList, Form} from '~/components/forms'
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
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {sampleData} from '~/routes/events+/$id_+/_setup+/templates+/$slug'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {useIsPending} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

const TemplateSchema = z.object({
	body: z.string(),
	rawBody: z.string(),
	channel: z.nativeEnum(Channel),
})

export const action = serverOnly$(
	async ({request, params}: ActionFunctionArgs) => {
		const templateId = params.id
		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {
			schema: TemplateSchema.transform(data => {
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
	template?: Pick<Template, 'id' | 'body' | 'rawBody' | 'channel'>
}) {
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(TemplateSchema),
		defaultValue: {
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
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<Form {...getFormProps(form)} method="POST" className="flex flex-col gap-3">
			<input {...getInputProps(fields.channel, {type: 'hidden'})} />
			<input {...getInputProps(fields.body, {type: 'hidden'})} />
			<input {...getInputProps(fields.rawBody, {type: 'hidden'})} />
			<div className="flex flex-col items-start justify-start">
				<Select value={channel.value} onValueChange={channel.change}>
					<SelectTrigger className="w-auto gap-1">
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
				<div className="min-h-[32px] px-4 pb-3 pt-1">
					{fields.channel.errorId ? (
						<ErrorList
							id={fields.channel.errorId}
							errors={fields.channel.errors}
						/>
					) : null}
				</div>
			</div>
			<div>
				<GrapejsEditor
					body={fields.body}
					rawBody={fields.rawBody}
					data={sampleData}
				/>
				<div className="min-h-[32px] px-4 pb-3 pt-1">
					{fields.body.errorId ? (
						<ErrorList id={fields.body.errorId} errors={fields.body.errors} />
					) : null}
				</div>
			</div>
			<div className="flex flex-col items-end">
				<Button className="gap-3" disabled={isPending}>
					Save <Spinner active={isLoading} />
				</Button>
			</div>
		</Form>
	)
}
