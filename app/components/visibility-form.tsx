import {ColumnVisibilityFormSchema} from '@/utils/contacts/schemas'
import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {
	TOGGLE_COLUMN_INTENT,
	type action as contactsAction,
} from '~/app/routes/contacts+/route'
import {Button} from './ui/button'

export function VisibilityForm({
	column,
	children,
}: {
	column: string
	children: React.ReactNode
}) {
	const fetcher = useFetcher<typeof contactsAction>({key: TOGGLE_COLUMN_INTENT})
	const [form, fields] = useForm({
		constraint: getZodConstraint(ColumnVisibilityFormSchema),
		defaultValue: {
			column,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ColumnVisibilityFormSchema})
		},
	})
	return (
		<fetcher.Form {...getFormProps(form)} method="POST" className="w-full">
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<input {...getInputProps(fields.column, {type: 'hidden'})} />
			<Button
				type="submit"
				variant="ghost"
				className="w-full items-center justify-start"
			>
				{children}
			</Button>
		</fetcher.Form>
	)
}
