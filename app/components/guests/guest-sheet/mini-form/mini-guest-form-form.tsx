import {ErrorList, Field, SwitchField} from '@/components/forms'
import {InputErrorWrapper} from '@/components/input_error_wrapper'
import {Button} from '@/components/ui/button'
import {ScrollArea} from '@/components/ui/scroll-area'
import {SheetFooter} from '@/components/ui/sheet'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {
	MiniGuestFormSchema,
	type action as miniGuestFormAction,
	type loader as miniGuestFormLoader,
} from '@/routes/api+/mini_guest_forms+/route'
import {cn} from '@/utils/misc/misc'
import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {LoaderCircle} from 'lucide-react'
import {motion} from 'motion/react'
import {useQueryState} from 'nuqs'
import {useEffect, useRef} from 'react'
import {useParams} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {type ContactCoreField, ViewFieldType} from '~/prisma/client'
import {MiniguestFormFieldFieldset} from './mini-guest-form-field-fieldset'

type CoreField = {
	fieldType: 'CORE'
	coreField: ContactCoreField
	customFieldId?: never
	order?: number
}
type CustomField = {
	fieldType: 'CUSTOM'
	coreField?: never
	customFieldId: string
	order?: number
}

type Field = CoreField | CustomField

export type MiniGuestFormType = {
	id: string
	title: string
	fields: Field[]
	showRating: boolean
}

export function MiniGuestFormForm({
	existingForm,
	onClose,
}: {
	existingForm?: MiniGuestFormType | null
	onClose: (reload?: boolean) => void
}) {
	const fetcher = useAsyncFetcher<typeof miniGuestFormAction>()
	const customFieldsFetcher = useAsyncFetcher<typeof miniGuestFormLoader>()
	const params = useParams()
	const [detailsTab] = useQueryState('detailsTab')

	const [form, fields] = useForm({
		id: `mini-guest-form-${existingForm ? JSON.stringify(existingForm) : 'new'}`,
		constraint: getZodConstraint(MiniGuestFormSchema),
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data.result : undefined,
		defaultValue: {
			title: existingForm?.title ?? '',
			eventId: params.id,
			guestId: params.guestId,
			showRating:
				existingForm?.showRating !== undefined ? existingForm.showRating : true,
			fields: existingForm?.fields ?? [
				{fieldType: ViewFieldType.CORE, order: 1},
			],
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: MiniGuestFormSchema})
		},
	})

	const viewFields = fields.fields
		.getFieldList()
		.sort(
			(a, b) =>
				parseInt(a.getFieldset().order.initialValue ?? '9999') -
				parseInt(b.getFieldset().order.initialValue ?? '9999'),
		)
	const formAction = `/api/mini_guest_forms${existingForm ? `/${existingForm.id}/edit` : ''}`
	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	const formRef = useRef<HTMLFormElement>(null)
	async function submit() {
		if (fetcher.state === 'idle' && formRef.current) {
			const data = await fetcher.submit(formRef.current)
			if (data?.status !== 'error') {
				onClose(true)
			}
		}
	}

	useEffect(() => {
		if (customFieldsFetcher.state === 'idle' && !customFieldsFetcher.data) {
			customFieldsFetcher.load('/api/mini_guest_forms')
		}
	}, [customFieldsFetcher])

	const open = existingForm
		? detailsTab === `${existingForm.title}-edit`
		: detailsTab === 'new-form'

	if (!open) {
		return null
	}

	return (
		<>
			<motion.div
				initial={{opacity: 0}}
				animate={{opacity: 1}}
				transition={{duration: 0.1, ease: 'easeInOut'}}
				className={cn(
					'relative flex flex-col outline-none h-1/2 flex-grow bg-accent border rounded-md px-2 mt-0',
				)}
			>
				<ScrollArea>
					<fetcher.Form
						ref={formRef}
						method="post"
						action={formAction}
						{...getFormProps(form)}
						className="flex flex-col grow gap-3 justify-between overflow-y-auto px-1"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
						<input {...getInputProps(fields.guestId, {type: 'hidden'})} />
						<div>
							<Field
								inputProps={{
									...getInputProps(fields.title, {type: 'text'}),
									placeholder: 'Enter a title',
								}}
								labelProps={{children: 'Title', htmlFor: fields.title.id}}
								errors={fields.title.errors}
							/>
							<SwitchField
								labelProps={{children: 'Show Lead Score'}}
								inputProps={getInputProps(fields.showRating, {type: 'hidden'})}
							/>
							<ul className="space-y-3">
								{viewFields.map((field, index) => (
									<li key={field.key}>
										<MiniguestFormFieldFieldset
											config={field}
											form={form}
											fields={fields}
											index={index}
											customFields={
												customFieldsFetcher.data?.customFields || []
											}
										/>
									</li>
								))}
							</ul>
							<div className="flex justify-end">
								<Button
									type="button"
									onClick={() =>
										form.insert({
											name: fields.fields.name,
											defaultValue: {fieldType: ViewFieldType.CORE},
										})
									}
									variant="link"
									className="group flex gap-3 items-center !outline-none !border-0 !ring-0"
								>
									<span>add a field</span>
								</Button>
							</div>
							<InputErrorWrapper>
								{fields.fields.errors ? (
									<ErrorList errors={fields.fields.errors} />
								) : null}
							</InputErrorWrapper>
						</div>
					</fetcher.Form>
				</ScrollArea>
			</motion.div>

			{open ? (
				<SheetFooter className="flex flex-row gap-3 items-center pt-3">
					<Button
						type="button"
						variant="default"
						className="flex-1"
						onClick={() => onClose()}
					>
						Cancel
					</Button>
					<Button
						type="button"
						className="flex-1 relative"
						disabled={isPending}
						onClick={submit}
						loading={isLoading}
					>
						{existingForm ? 'Update' : 'Add'}
						<LoaderCircle className="size-5 absolute inset-y-0 h-full right-3 animate-spin" />
					</Button>
				</SheetFooter>
			) : null}
		</>
	)
}
