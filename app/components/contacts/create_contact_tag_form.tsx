import {
	TagSchema,
	type action as createCustomTagAction,
} from '@/routes/api+/contacts+/$id.contactTags'
import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useEffect, useState} from 'react'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {Field} from '../forms'
import PlusSignIcon from '../icons/plus-sign-icon'
import {Button} from '../ui/button'

export const TOGGLE_COLUMN_INTENT = 'createCustomTagAction'

export function CreateContactTagForm({contactId}: {contactId: string}) {
	const [showForm, setShowForm] = useState(false)
	const fetcher = useFetcher<typeof createCustomTagAction>({
		key: `${TOGGLE_COLUMN_INTENT}-${contactId}`,
	})
	const [form, fields] = useForm({
		constraint: getZodConstraint(TagSchema),
		lastResult: fetcher?.data?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TagSchema})
		},
	})

	useEffect(() => {
		if (
			(fetcher.state === 'idle' && fetcher.data?.status === 'success') ||
			fetcher.state !== 'idle'
		) {
			setShowForm(false)
		} else if (fetcher.state === 'idle' && fetcher.data?.status === 'error') {
			setShowForm(true)
		}
	}, [fetcher.data?.status, fetcher.state])

	useEffect(() => {
		function hideForm(e: KeyboardEvent) {
			if (e.key === 'Escape') {
				setShowForm(false)
			}
		}

		window.addEventListener('keyup', hideForm)
		return () => {
			window.removeEventListener('keyup', hideForm)
		}
	}, [])

	if (!showForm) {
		return (
			<Button
				onClick={() => setShowForm(true)}
				variant="link"
				size="icon"
				className="size-6 transition-all group-hover:!opacity-100 md:opacity-0"
			>
				<span className="sr-only">Add tag</span>
				<PlusSignIcon />
			</Button>
		)
	}

	return (
		<fetcher.Form
			{...getFormProps(form)}
			method="POST"
			action={`/api/contacts/${contactId}/contactTags`}
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<Field
				inputProps={{
					...getInputProps(fields.name, {type: 'text'}),
					placeholder: 'new',
					className: 'h-6 px-1 text-xs',
				}}
				labelProps={{htmlFor: fields.name.id}}
				errorWrapperClassName="!h-0 min-h-0 p-0"
				inputWrapperClassName="mt-0"
			/>
			<Button variant="primary" className="hidden">
				<div className="sr-only">add tag</div>
			</Button>
		</fetcher.Form>
	)
}
