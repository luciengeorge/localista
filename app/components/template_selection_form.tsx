import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {Tick02Icon} from '@hugeicons/react'
import {type Channel, type TemplateType} from '@prisma/client'
import {useLoaderData} from '@remix-run/react'
import {useSpinDelay} from 'spin-delay'
import {useIsPending} from '~/hooks/use-is-pending'
import {TemplateSelectionFormSchema} from '~/routes/api+/templates+/select'
import {type loader as templateLoader} from '~/routes/events+/$id+/communication+/$slug'
import {cn} from '~/utils/misc/misc'
import {ErrorList, Form} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Spinner} from './spinner'
import {AspectRatio} from './ui/aspect-ratio'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {Card, CardFooter} from './ui/card'
import {Label} from './ui/label'
import {RadioGroup, RadioGroupItem} from './ui/radio-group'

export function TemplateSelectionForm({
	type,
	channel,
	eventId,
}: {
	type: TemplateType
	channel: Channel
	eventId: string
}) {
	const {templates} = useLoaderData<typeof templateLoader>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(TemplateSelectionFormSchema),
		defaultValue: {
			eventId,
			type,
			channel,
			templateId: templates[0]?.id,
		},
	})
	const templateId = useInputControl(fields.templateId)
	const selectedTemplate = templates.find(
		template => templateId.value === template.id,
	)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<Form
			{...getFormProps(form)}
			method="POST"
			action="/api/templates/select"
			reloadDocument
		>
			<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
			<input {...getInputProps(fields.type, {type: 'hidden'})} />
			<input {...getInputProps(fields.channel, {type: 'hidden'})} />
			<input {...getInputProps(fields.templateId, {type: 'hidden'})} />
			<div className="grid md:grid-cols-2">
				<RadioGroup
					defaultValue={templateId.value}
					onValueChange={templateId.change}
					className="w-full bg-accent p-6 rounded-l-xl"
				>
					<Label htmlFor={fields.templateId.id} className="text-lg">
						Pick a template
					</Label>
					<div className="grid grid-cols-1 md:grid-cols-2 w-full gap-3">
						{templates.map(template => (
							<div className="w-full relative" key={template.id}>
								<RadioGroupItem
									value={template.id}
									id={`template-${template.id}`}
									className="hidden"
								/>

								<Card
									className={cn('relative w-full border-2', {
										'border-primary': templateId.value === template.id,
									})}
								>
									<Badge
										className="absolute top-2 left-2 z-50"
										variant="primary"
									>
										{template.name}
									</Badge>
									<AspectRatio ratio={3 / 4} className="w-full rounded-t-xl">
										<iframe
											srcDoc={template.body}
											title="template"
											className="w-full h-full rounded-t-xl"
										/>
									</AspectRatio>

									<CardFooter className="pt-6 justify-end gap-3">
										{templateId.value === template.id ? (
											<span className="flex items-center gap-2 text-primary h-9">
												selected <Tick02Icon className="size-5" />
											</span>
										) : (
											<Label
												htmlFor={`template-${template.id}`}
												className={cn(buttonVariants(), 'cursor-pointer')}
											>
												Select
											</Label>
										)}
									</CardFooter>
								</Card>
							</div>
						))}
					</div>
				</RadioGroup>
				<div className="bg-white rounded-r-xl">
					{selectedTemplate ? (
						<iframe
							srcDoc={selectedTemplate.body}
							title="template"
							className="w-full h-full rounded-r-xl"
						/>
					) : null}
				</div>
			</div>
			<InputErrorWrapper>
				<ErrorList
					id={fields.templateId.errorId}
					errors={fields.templateId.errors}
				/>
			</InputErrorWrapper>
			<div className="flex items-center gap-3 justify-end">
				<Button
					variant="default"
					name="intent"
					value="skip"
					disabled={isPending}
				>
					Skip <Spinner active={isLoading} />
				</Button>
				<Button
					variant="primary"
					name="intent"
					value="save"
					disabled={isPending}
				>
					Use template <Spinner active={isLoading} />
				</Button>
			</div>
		</Form>
	)
}
