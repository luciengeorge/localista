import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ViewIcon, ViewOffIcon} from '@hugeicons/react'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {
	TOGGLE_COLUMN_INTENT,
	type action as contactsAction,
	type loader as contactsLoader,
} from '~/routes/contacts'
import {ColumnVisibilityFormSchema} from '~/utils/contacts/schemas'
import {Button} from './ui/button'

export function VisibilityForm({column}: {column: string}) {
	const {hiddenColumns} = useLoaderData<typeof contactsLoader>()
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
				{hiddenColumns.includes(column) ? (
					<ViewOffIcon className="size-4" />
				) : (
					<ViewIcon className="size-4 text-primary" />
				)}
				{capitalCase(column)}
			</Button>
		</fetcher.Form>
	)
}
