import {
	type FieldMetadata,
	getFieldsetProps,
	getInputProps,
	useInputControl,
} from '@conform-to/react'
import {useLoaderData} from '@remix-run/react'
import {type z} from 'zod'
import {
	type ClientSchema,
	type loader as settingsLoader,
} from '~/routes/settings+'
import {ErrorList, Field} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Label} from './ui/label'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export function ClientFieldset({
	config,
}: {
	config: FieldMetadata<z.infer<typeof ClientSchema>>
}) {
	const {emailAccounts} = useLoaderData<typeof settingsLoader>()
	const clientFieldset = config.getFieldset()
	const sendEmailFromField = useInputControl(clientFieldset.emailAccountId)

	return (
		<fieldset {...getFieldsetProps(config)}>
			<input
				{...getInputProps(clientFieldset.emailAccountId, {type: 'hidden'})}
				defaultValue={sendEmailFromField.value}
			/>
			<Field
				inputProps={{...getInputProps(clientFieldset.name, {type: 'text'})}}
				labelProps={{children: 'Name'}}
				errors={clientFieldset.name.errors}
			/>
			<Label htmlFor={clientFieldset.emailAccountId.id}>
				Send RSVP emails from
			</Label>
			<Select
				value={sendEmailFromField.value}
				onValueChange={sendEmailFromField.change}
				disabled={emailAccounts.length === 0}
			>
				<SelectTrigger className="mt-2">
					<SelectValue placeholder="Select an email to send RSVP emails from" />
				</SelectTrigger>
				<SelectContent>
					{emailAccounts.map(emailAccount => (
						<SelectItem key={emailAccount.id} value={emailAccount.id}>
							{emailAccount.user.firstName} {emailAccount.user.lastName}{' '}
							{`<${emailAccount.email}>`}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<InputErrorWrapper>
				<ErrorList errors={clientFieldset.emailAccountId.errors} />
			</InputErrorWrapper>
		</fieldset>
	)
}
