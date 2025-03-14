import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	data,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Form, useActionData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only/macros'
import {ErrorList, Field} from '~/components/forms.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {Button} from '~/components/ui/button.tsx'
import {ResetPasswordSchema} from '~/utils/auth/auth-schemas.ts'
import {requireAnonymous, resetUserPassword} from '~/utils/auth/auth.server.ts'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {verifySessionStorage} from '~/utils/cookies/verify.server.ts'
import {prisma} from '~/utils/data/db.server.ts'
import {type VerifyFunctionArgs} from './verify.tsx'

import {Logo} from '~/components/icons/logo.tsx'
import {useIsPending} from '~/hooks/use-is-pending.ts'
import {validatePostRequest} from '~/utils/forms/forms.server.ts'

const RESET_PASSWORD_USERNAME_SESSION_KEY = 'resetPasswordUsername'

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
			title: 'Reset your Password | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Reset your Password | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/reset-password`,
		},
	]
}

export const handleVerification = serverOnly$(
	async ({request, submission, verificationId}: VerifyFunctionArgs) => {
		invariantResponse(
			submission.status === 'success',
			'submission should be successful by now',
			{status: 400},
		)
		const target = submission.value.target
		const user = await prisma.user.findFirst({
			where: {email: target},
			select: {email: true, id: true},
		})

		if (!user) {
			return data(
				{
					status: 'error',
					result: submission.reply({
						formErrors: ['invalid code'],
					}),
				} as const,
				{
					status: 400,
				},
			)
		}

		await prisma.verification.delete({
			where: {id: verificationId},
		})

		const verifySession = await verifySessionStorage.getSession(
			request.headers.get('cookie'),
		)
		verifySession.set(RESET_PASSWORD_USERNAME_SESSION_KEY, user.email)
		return redirect('/reset-password', {
			headers: {
				'set-cookie': await verifySessionStorage.commitSession(verifySession),
			},
		})
	},
)

export const requireResetPasswordEmail = serverOnly$(
	async (request: Request) => {
		await requireAnonymous(request)

		const verifySession = await verifySessionStorage.getSession(
			request.headers.get('cookie'),
		)
		const resetPasswordEmail = verifySession.get(
			RESET_PASSWORD_USERNAME_SESSION_KEY,
		)
		if (typeof resetPasswordEmail !== 'string' || !resetPasswordEmail) {
			throw redirect('/forgot-password')
		}
		return resetPasswordEmail
	},
)

export async function loader({request}: LoaderFunctionArgs) {
	const resetPasswordUsername = await requireResetPasswordEmail!(request)

	return {resetPasswordUsername}
}

export async function action({request}: ActionFunctionArgs) {
	const resetPasswordUsername = await requireResetPasswordEmail!(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {schema: ResetPasswordSchema})

	if (submission.status !== 'success') {
		return data(
			{
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {password} = submission.value
	await resetUserPassword({email: resetPasswordUsername, password})
	const verifySession = await verifySessionStorage.getSession(
		request.headers.get('cookie'),
	)
	return await redirectWithToast(
		'/login',
		{
			title: 'Password reset successful!',
			description: 'Your password has been reset, please log in',
			status: 'success',
		},
		{
			headers: {
				'set-cookie': await verifySessionStorage.destroySession(verifySession),
			},
		},
	)
}

export default function ResetPassword() {
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		id: 'reset_password_form',
		constraint: getZodConstraint(ResetPasswordSchema),
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ResetPasswordSchema})
		},
	})

	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<>
			<div className="flex w-full flex-col items-center gap-6">
				<Logo className="size-20 [&>path.fill-secondary-300]:fill-primary" />
				<h2 className="text-center leading-9 tracking-tight text-gray-900">
					Reset your password
				</h2>
			</div>
			<div className="w-full">
				<Form method="POST" {...getFormProps(form)}>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<Field
						inputProps={{
							...getInputProps(fields.password, {type: 'password'}),
							type: 'password',
							autoFocus: true,
							placeholder: 'Enter your password',
						}}
						labelProps={{htmlFor: fields.password.id, children: 'Password'}}
						errors={fields.password.errors}
					/>
					<Field
						inputProps={{
							...getInputProps(fields.confirmPassword, {type: 'password'}),
							type: 'password',
							placeholder: 'Confirm your password',
						}}
						labelProps={{
							htmlFor: fields.confirmPassword.id,
							children: 'Confirm password',
						}}
						errors={fields.confirmPassword.errors}
					/>
					<ErrorList errors={form.errors} />
					<Button
						className="w-full"
						disabled={isPending}
						variant={
							Boolean(form.errors?.length) ||
							Boolean(fields.password.errors?.length) ||
							Boolean(fields.confirmPassword.errors?.length)
								? 'destructive'
								: 'primary'
						}
					>
						<span className="flex gap-2 items-center justify-center">
							Reset password
						</span>
						<Spinner active={isLoading} />
					</Button>
				</Form>
			</div>
		</>
	)
}
