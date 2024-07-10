import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {CustomFieldDataType} from '@prisma/client'
import {Form, useActionData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {
	CustomFieldFormSchema,
	type action as customFieldAction,
} from '~/routes/customFields+/index'
import {useIsPending} from '~/utils/misc'
import {ErrorList, Field} from './forms'
import {Label} from './label'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {Dialog, DialogContent, DialogHeader} from './ui/dialog'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export function CustomFieldFormDialog({
	open,
	setOpen,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
}) {
	const actionData = useActionData<typeof customFieldAction>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(CustomFieldFormSchema),
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: CustomFieldFormSchema})
		},
	})
	const datatype = useInputControl(fields.datatype)
	const selectableItems = Object.keys(CustomFieldDataType)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent>
				<DialogHeader>Add a new column</DialogHeader>
				<Form {...getFormProps(form)} method="POST" action="/customFields">
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<Field
						inputProps={{...getInputProps(fields.label, {type: 'text'})}}
						labelProps={{children: 'Name', htmlFor: fields.label.id}}
						errors={fields.label.errors}
					/>

					<Label>Type</Label>
					<div className="mt-2">
						<Select onValueChange={datatype.change}>
							<SelectTrigger>
								<SelectValue placeholder="Select a type" />
							</SelectTrigger>
							<SelectContent>
								{selectableItems.map(item => (
									<SelectItem key={item} value={item}>
										{item}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="min-h-[32px] px-4 pb-3 pt-1">
						<ErrorList errors={fields.datatype.errors} />
					</div>

					<Field
						inputProps={{...getInputProps(fields.defaultValue, {type: 'text'})}}
						labelProps={{
							children: 'Default Value (optional)',
							htmlFor: fields.defaultValue.id,
						}}
						errors={fields.defaultValue.errors}
					/>

					<ErrorList errors={form.errors} />

					<Button disabled={isPending} className="gap-3 items-center">
						<span>Save</span> <Spinner active={isLoading} />
					</Button>
				</Form>
			</DialogContent>
		</Dialog>
	)
}
