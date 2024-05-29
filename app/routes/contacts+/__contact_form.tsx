import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {type Contact} from '@prisma/client'
import {json, type ActionFunctionArgs} from '@remix-run/node'
import {Form} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {Field} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {SubmitButton} from '~/components/submit_button'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {useIsPending} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

const ContactFormSchema = z.object({
	firstName: z.string(),
	lastName: z.string(),
	birthdate: z.string(),
})

export const action = serverOnly$(async ({request}: ActionFunctionArgs) => {
	await requireClient(request)
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {schema: ContactFormSchema})

	if (submission.status !== 'success') {
		return json(
			{
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	return await redirectWithToast('/contacts/new', {
		status: 'success',
		description: 'The contact was successfully created.',
	})
})

export function ContactForm({
	contact,
}: {
	contact?: Omit<Contact, 'createdAt' | 'updatedAt'>
}) {
	const [form, fields] = useForm({
		constraint: getZodConstraint(ContactFormSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ContactFormSchema})
		},
		defaultValue: {
			firstName: contact?.firstName,
			lastName: contact?.lastName,
			birthdate: contact?.birthdate,
		},
	})
	const isPending = useIsPending()

	return (
		<Form method="POST" {...getFormProps(form)} className="sm:col-start-2">
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<Field
				inputProps={{
					...getInputProps(fields.firstName, {type: 'text'}),
					placeholder: 'John Doe',
				}}
				labelProps={{htmlFor: fields.firstName.id, children: 'First name'}}
				errors={fields.firstName.errors}
			/>
			<div className="flex justify-end">
				<SubmitButton
					disabled={isPending}
					className="flex items-center gap-3"
					variant={
						Boolean(form.errors?.length) ||
						Boolean(fields.firstName.errors?.length)
							? 'destructive'
							: 'default'
					}
				>
					Create <Spinner active={isPending} />
				</SubmitButton>
			</div>
		</Form>
	)
}
