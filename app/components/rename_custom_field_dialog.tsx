import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {Edit01Icon} from '@hugeicons/react'
import {type CustomField} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useEffect} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {type action as customFieldEditAction} from '~/routes/api+/customFields+/$id'
import {CustomFieldEditSchema} from '~/utils/custom_field/schema'
import {Field} from './forms'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {DialogHeader, DialogTitle} from './ui/dialog'
import {ResponsiveDialog, ResponsiveDialogContent} from './ui/responsive-dialog'

export function RenameCustomFieldDialog({
	open,
	setOpen,
	customField,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
	customField: Pick<CustomField, 'id' | 'name'>
}) {
	const fetcher = useFetcher<typeof customFieldEditAction>({
		key: `edit-custom-field-${customField.id}-${customField.name}`,
	})
	const [form, fields] = useForm({
		id: `edit-custom-field-${customField.id}-${customField.name}`,
		constraint: getZodConstraint(CustomFieldEditSchema),
		defaultValue: {
			label: capitalCase(customField.name),
		},
	})
	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	useEffect(() => {
		if (fetcher.state === 'idle' && fetcher.data?.status === 'success') {
			setOpen(false)
			fetcher.load('/api/fetcher/reset')
		}
	}, [fetcher, setOpen])

	return (
		<ResponsiveDialog open={open} onOpenChange={setOpen}>
			<ResponsiveDialogContent>
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<Edit01Icon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left space-y-3">
						<DialogHeader>
							<DialogTitle>Rename column</DialogTitle>
						</DialogHeader>
					</div>
				</div>

				<fetcher.Form
					{...getFormProps(form)}
					method="POST"
					action={`/api/customFields/${customField.id}`}
					className="w-full"
				>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<Field
						inputProps={{
							...getInputProps(fields.label, {type: 'text'}),
						}}
						labelProps={{children: 'Name', htmlFor: fields.label.id}}
						errors={fields.label.errors}
					/>
					<div className="flex items-center justify-end gap-3">
						<Button
							type="button"
							variant="default"
							onClick={() => setOpen(false)}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={isPending}>
							Save <Spinner active={isLoading} className="size-4" />
						</Button>
					</div>
				</fetcher.Form>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
