import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {Form} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {Field} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {SubmitButton} from '~/components/submit_button'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {useIsPending} from '~/utils/misc'

const CustomerFormSchema = z.object({
	name: z.string(),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireClient(request)
	await requireUser(request)

	return json({})
}

export async function action({request}: ActionFunctionArgs) {
	await requireClient(request)
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	return json({}, {status: 201})
}

export default function NewCustomer() {
	const [form, fields] = useForm({
		constraint: getZodConstraint(CustomerFormSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: CustomerFormSchema})
		},
	})
	const isPending = useIsPending()

	return (
		<>
			<h2 className="heading mb-4">Enter your customer details</h2>
			<div className="grid sm:grid-cols-3">
				<Form method="POST" {...getFormProps(form)} className="sm:col-start-2">
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<Field
						inputProps={{
							...getInputProps(fields.name, {type: 'text'}),
							placeholder: 'John Doe',
						}}
						labelProps={{htmlFor: fields.name.id, children: 'Name'}}
						errors={fields.name.errors}
					/>
					<div className="flex justify-end">
						<SubmitButton
							disabled={isPending}
							className="flex items-center gap-3"
							variant={
								Boolean(form.errors?.length) ||
								Boolean(fields.name.errors?.length)
									? 'destructive'
									: 'default'
							}
						>
							Create <Spinner active={isPending} />
						</SubmitButton>
					</div>
				</Form>
			</div>
		</>
	)
}
