import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {data, type ActionFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useActionData} from '@remix-run/react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {ForgotPasswordEmail} from '~/components/emails/forgot_password_email.tsx'
import {ErrorList, Field, Form} from '~/components/forms.tsx'
import {Logo} from '~/components/icons/logo.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {Button} from '~/components/ui/button.tsx'
import {PROD_DOMAIN} from '~/root.tsx'
import {requireAnonymous} from '~/utils/auth.server.ts'
import {ForgotPasswordSchema} from '~/utils/auth_schemas.ts'
import {validateCSRF} from '~/utils/cookies/csrf.server.ts'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {sendEmail} from '~/utils/email.server.ts'
import {checkHoneypot} from '~/utils/honeypot.server.ts'
import {useIsPending} from '~/utils/misc'
import {prepareVerification} from './verify.tsx'

export const tenMinutes = 10 * 60 // 10 minutes in seconds

export const meta: MetaFunction = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Forgot your Password | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Forgot your Password | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${PROD_DOMAIN}/forgot-password`,
		},
	]
}

export async function action({request}: ActionFunctionArgs) {
	await requireAnonymous(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = await parseWithZod(formData, {
		schema: ForgotPasswordSchema.transform(async (data, ctx) => {
			const user = await prisma.user.findFirst({
				where: {
					email: data.email,
				},
				select: {id: true, email: true},
			})

			if (!user) {
				ctx.addIssue({
					path: ['email'],
					code: z.ZodIssueCode.custom,
					message: 'No user found with that email',
				})
				return z.NEVER
			}

			return {...data, user}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {email, user} = submission.value

	const {verifyUrl, redirectTo, otp} = await prepareVerification!({
		period: tenMinutes,
		request,
		type: 'reset_password',
		target: email,
	})

	const response = await sendEmail({
		to: user.email,
		subject: 'Reset your password',
		react: (
			<ForgotPasswordEmail
				onboardingUrl={verifyUrl.toString()}
				verificationCode={otp}
			/>
		),
	})

	if (response.status === 'success') {
		throw await redirectWithToast(redirectTo.toString(), {
			title: 'Check your email',
			description: `We've sent you an email with a link to reset your password`,
			status: 'success',
		})
	} else {
		return data(
			{
				status: 'error',
				result: submission.reply({formErrors: [response.error.message]}),
			} as const,
			{status: 500},
		)
	}
}

export default function ForgotPassword() {
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		id: 'forgot_password',
		constraint: getZodConstraint(ForgotPasswordSchema),
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ForgotPasswordSchema})
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<>
			<div className="flex w-full flex-col items-center gap-6">
				<Logo className="size-20 [&>path.fill-secondary-300]:fill-primary" />
				<h2 className="text-center leading-9 tracking-tight text-gray-900">
					Forgot your password?
				</h2>
			</div>
			<div className="w-full">
				<Form method="POST" {...getFormProps(form)}>
					<Field
						inputProps={{
							...getInputProps(fields.email, {type: 'text'}),
							autoFocus: true,
							placeholder: 'Enter your Email',
						}}
						labelProps={{
							htmlFor: fields.email.id,
							children: 'Email',
						}}
						errors={fields.email.errors}
					/>
					<ErrorList errors={form.errors} id={form.errorId} />
					<Button
						className="w-full mb-1 relative"
						disabled={isPending}
						variant={
							Boolean(form.errors?.length) ||
							Boolean(fields.email.errors?.length)
								? 'destructive'
								: 'primary'
						}
					>
						<span className="flex gap-2 items-center justify-center">
							Get reset link
						</span>
						<Spinner
							active={isLoading}
							className="absolute right-3 inset-y-0 h-full"
						/>
					</Button>
					<p>
						Have an account?{' '}
						<Link
							to="/login"
							className="underline-offset-4 text-sm font-medium"
						>
							Login
						</Link>
					</p>
				</Form>
			</div>
		</>
	)
}
