import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {PaperAirplaneIcon} from '@heroicons/react/24/solid'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Form, useActionData, useLoaderData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {VerificationEmail} from '~/components/emails/verification_email'
import {ErrorList, Field} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {SubmitButton} from '~/components/submit_button'
import {User} from '~/components/user'
import {requireUser} from '~/utils/auth.server'
import {UserSchema, redirectToQueryParam} from '~/utils/auth_schemas'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {useIsPending} from '~/utils/misc'
import {createToastHeaders} from '~/utils/toast.server'
import {prepareVerification} from '../_auth+/verify'

export const tenMinutes = 10 * 60 // 10 minutes in seconds

export const meta: MetaFunction = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta => 'name' in meta && !['og:title'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Users',
		},
		{
			name: 'og:title',
			content: 'Users',
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)
	const users = await prisma.user.findMany({
		where: {client: client},
		select: {id: true, email: true, name: true},
	})

	return json({users})
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)

	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = await parseWithZod(formData, {
		schema: UserSchema.superRefine(async (data, ctx) => {
			const existingUser = await prisma.user.findUnique({
				where: {email: data.email},
				select: {id: true},
			})
			if (existingUser) {
				ctx.addIssue({
					path: ['email'],
					code: z.ZodIssueCode.custom,
					message: 'A user with this email address already exists',
				})
				return z.NEVER
			}
		}),
		async: true,
	})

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

	const {email, redirectTo: postVerificationRedirectTo} = submission.value
	const {verifyUrl, otp} = await prepareVerification!({
		period: tenMinutes,
		request,
		type: 'onboarding',
		target: email,
		redirectTo: postVerificationRedirectTo,
	})

	const response = await sendEmail({
		to: email,
		subject: 'Verify your email address',
		react: (
			<VerificationEmail
				onboardingUrl={verifyUrl.toString()}
				verificationCode={otp}
			/>
		),
	})

	if (response.status === 'success') {
		return json(
			{
				result: {},
			},
			{
				headers: await createToastHeaders({
					status: 'success',
					description: 'Verification email sent',
				}),
			},
		)
	} else {
		return json(
			{
				result: submission.reply({
					formErrors: [response.error.message],
				}),
			},
			{
				status: 500,
			},
		)
	}
}

export default function SignUp() {
	const {users} = useLoaderData<typeof loader>()
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(UserSchema),
		lastResult: actionData?.result,
		onValidate({formData}) {
			const result = parseWithZod(formData, {schema: UserSchema})
			return result
		},
		shouldRevalidate: 'onBlur',
	})
	const isPending = useIsPending()

	return (
		<div>
			<h1 className="heading">Onboard someone from your team</h1>
			<div>
				<Form method="POST" {...getFormProps(form)}>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<Field
						inputProps={{
							...getInputProps(fields.email, {type: 'email'}),
							autoFocus: true,
							placeholder: 'Enter your email',
						}}
						labelProps={{htmlFor: fields.email.id, children: 'Email'}}
						errors={fields.email.errors}
					/>
					<input
						{...getInputProps(fields[redirectToQueryParam], {
							type: 'hidden',
						})}
					/>

					<ErrorList errors={form.errors} />
					<SubmitButton
						className="gap-3 mb-2"
						type="submit"
						disabled={isPending}
						variant={
							Boolean(form.errors?.length) ||
							Boolean(fields.email.errors?.length)
								? 'destructive'
								: 'default'
						}
					>
						<span className="flex gap-2 items-center justify-center">
							Send onboarding instructions
						</span>
						{isPending ? null : <PaperAirplaneIcon className="size-4" />}
						<Spinner active={isPending} />
					</SubmitButton>
				</Form>
			</div>
			<div className="mt-8 flow-root px-4 sm:px-6 lg:px-8">
				<div className="-mx-4 -my-2 sm:-mx-6 lg:-mx-8">
					<div className="inline-block min-w-full py-2 align-middle">
						<table className="min-w-full border-separate border-spacing-0">
							<thead>
								<tr>
									<th
										scope="col"
										className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 pl-4 pr-3 backdrop-blur backdrop-filter sm:pl-6 lg:pl-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
									>
										Name
									</th>
									<th
										scope="col"
										className="sticky top-0 z-10 hidden border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter lg:table-cell px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
									>
										EMAIL
									</th>
									<th
										scope="col"
										className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 pl-3 pr-4 backdrop-blur backdrop-filter sm:pr-6 lg:pr-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500"
									>
										<span className="sr-only">Revoke</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{users.map((user, index) => (
									<User
										key={user.id}
										user={user}
										total={users.length}
										index={index}
									/>
								))}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</div>
	)
}
