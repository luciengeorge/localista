import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {PaperAirplaneIcon} from '@heroicons/react/24/solid'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Form, useActionData} from '@remix-run/react'
import clsx from 'clsx'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {VerificationEmail} from '~/components/emails/verification_email'
import {ErrorList, Field} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {SubmitButton} from '~/components/submit_button'
import {requireUser} from '~/utils/auth.server'
import {UserSchema, redirectToQueryParam} from '~/utils/auth_schemas'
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
			title: 'Signup',
		},
		{
			name: 'og:title',
			content: 'Signup',
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return json({})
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
		<div className="full-screen-h flex w-screen items-center justify-center">
			<div className="flex min-h-full w-full min-w-full flex-col items-center justify-center px-6 py-12 lg:px-8">
				<main
					className={clsx(
						'flex min-w-full flex-col items-center rounded-md border p-5 md:min-w-96 gap-6',
					)}
				>
					<div className="w-full p-5">
						<div className="flex w-full flex-col items-center">
							<h2 className="text-center leading-9 tracking-tight text-gray-900">
								Onboard someone
							</h2>
							<h2 className="text-center leading-9 tracking-tight text-gray-900">
								from your team
							</h2>
						</div>

						<div className="w-full">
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
									className={`w-full gap-3 mb-2`}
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
					</div>
				</main>
			</div>
		</div>
	)
}
