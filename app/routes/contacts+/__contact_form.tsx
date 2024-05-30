import {
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {type Contact} from '@prisma/client'
import {json, type ActionFunctionArgs} from '@remix-run/node'
import {Form} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {Field, TextareaField} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {SubmitButton} from '~/components/submit_button'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {useIsPending} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

const ContactFormSchema = z.object({
	email: z.string().email(),
	salutation: z.string().optional(),
	firstName: z.string(),
	lastName: z.string(),
	birthdate: z.string().optional(),
	phone: z.string().optional(),
	mobilePhone: z.string().optional(),
	title: z.string().optional(),
	description: z.string().optional(),
})

export const action = serverOnly$(async ({request}: ActionFunctionArgs) => {
	const client = await requireClient(request)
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

	await prisma.contact.create({
		data: {
			...submission.value,
			name: `${submission.value.firstName} ${submission.value.lastName}`,
			client: {connect: {id: client.id}},
		},
	})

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
			email: contact?.email,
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
					...getInputProps(fields.email, {type: 'text'}),
					placeholder: 'John',
				}}
				labelProps={{htmlFor: fields.email.id, children: 'Email'}}
				errors={fields.email.errors}
			/>
			<Field
				inputProps={{
					...getInputProps(fields.firstName, {type: 'text'}),
					placeholder: 'John',
				}}
				labelProps={{htmlFor: fields.firstName.id, children: 'First name'}}
				errors={fields.firstName.errors}
			/>
			<Field
				inputProps={{
					...getInputProps(fields.lastName, {type: 'text'}),
					placeholder: 'Smith',
				}}
				labelProps={{htmlFor: fields.lastName.id, children: 'Last name'}}
				errors={fields.lastName.errors}
			/>
			<Field
				inputProps={{
					...getInputProps(fields.birthdate, {type: 'text'}),
					placeholder: '1999-01-01',
				}}
				labelProps={{htmlFor: fields.birthdate.id, children: 'Birthdate'}}
				errors={fields.birthdate.errors}
			/>
			<Field
				inputProps={{
					...getInputProps(fields.phone, {type: 'text'}),
					placeholder: '(123) 456 789',
				}}
				labelProps={{htmlFor: fields.phone.id, children: 'Phone'}}
				errors={fields.phone.errors}
			/>
			<Field
				inputProps={{
					...getInputProps(fields.mobilePhone, {type: 'text'}),
					placeholder: '(123) 456 789',
				}}
				labelProps={{htmlFor: fields.mobilePhone.id, children: 'Mobile Phone'}}
				errors={fields.mobilePhone.errors}
			/>
			<TextareaField
				textareaProps={{
					...getTextareaProps(fields.description),
					className: 'resize-none',
				}}
				labelProps={{htmlFor: fields.description.id, children: 'Description'}}
				errors={fields.description.errors}
			/>
			<div className="flex justify-end">
				<SubmitButton
					disabled={isPending}
					className="flex items-center gap-3"
					variant={
						Boolean(form.errors?.length) ||
						Boolean(fields.firstName.errors?.length) ||
						Boolean(fields.lastName.errors?.length) ||
						Boolean(fields.birthdate.errors?.length)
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
