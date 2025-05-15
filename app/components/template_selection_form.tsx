import {useIsPending} from '@/hooks/use-is-pending'
import {TemplateSelectionFormSchema} from '@/routes/api+/templates+/select'
import {getTemplatePrefillForType} from '@/utils/communication/emails/templates'
import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {Editor} from '@maily-to/core'
import {useSpinDelay} from 'spin-delay'
import {type Channel, type TemplateType} from '~/prisma/client'
import {Form} from './forms'
import {EnvelopePlusIcon} from './icons/envelope_plus_icon'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {Card} from './ui/card'
import {ScrollArea} from './ui/scroll-area'

export function TemplateSelectionForm({
	type,
	channel,
	eventId,
}: {
	type: TemplateType
	channel: Channel
	eventId: string
}) {
	const [form, fields] = useForm({
		id: 'template-selection',
		constraint: getZodConstraint(TemplateSelectionFormSchema),
		defaultValue: {
			eventId,
			type,
			channel,
		},
	})
	const prefillTemplate = getTemplatePrefillForType(type)
	const formAction = '/api/templates/select'
	const isPending = useIsPending({formAction})
	const isLoading = useSpinDelay(isPending)

	const styleTag = `<style>
  [data-type='variable'] {
    background-color: #f8d7da;
    color: #721c24;
    border-radius: 4px;
    padding: 2px 4px;
    width: fit-content;
  }
</style>`

	return (
		<Form
			{...getFormProps(form)}
			method="POST"
			action={formAction}
			className="h-px flex-grow flex flex-col"
		>
			<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
			<input {...getInputProps(fields.type, {type: 'hidden'})} />
			<input {...getInputProps(fields.channel, {type: 'hidden'})} />
			<div className="w-full grid grid-cols-1 h-full md:grid-cols-2 gap-4">
				<div className="flex flex-col h-[0] min-h-full bg-accent border rounded-lg ">
					<ScrollArea className="h-full border-b">
						<Editor
							key={type}
							contentHtml={styleTag + prefillTemplate.body}
							editable={false}
							config={{
								hasMenuBar: false,
								wrapClassName:
									'w-full [&>div]:h-full [&>div]:border-0 [&>div]:px-0 !bg-transparent',
								bodyClassName:
									'[&_img]:!object-contain [&_img]:!object-center !bg-transparent',
								contentClassName:
									'[&_img]:!object-contain [&_img]:!object-center !bg-transparent',
							}}
						/>
					</ScrollArea>
					<Button
						variant="primary"
						name="intent"
						value="use"
						disabled={isPending}
						className="self-end m-2"
					>
						Start with template <Spinner active={isLoading} />
					</Button>
				</div>
				<button
					name="intent"
					value="skip"
					disabled={isPending}
					className="h-full"
				>
					<Card className="flex items-center justify-center bg-accent text-muted-foreground h-full">
						{isLoading ? (
							<Spinner active={isLoading} className="text-foreground" />
						) : (
							<div className="flex flex-col items-center">
								<EnvelopePlusIcon className="size-12 fill-muted-foreground" />
								<p>Start from scratch</p>
							</div>
						)}
					</Card>
				</button>
			</div>
		</Form>
	)
}
