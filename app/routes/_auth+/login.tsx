import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {json, type MetaFunction} from '@remix-run/node'
import {Form, Link, useActionData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {useSpinDelay} from 'spin-delay'
import {parse} from 'tldts'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {CheckboxField, ErrorList, Field} from '~/components/forms.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {Button} from '~/components/ui/button.tsx'
import {login, requireAnonymous, sessionKey} from '~/utils/auth.server.ts'
import {LoginSchema} from '~/utils/auth_schemas.ts'
import {requireClient} from '~/utils/client.server.ts'
import {validateCSRF} from '~/utils/csrf.server.ts'
import {checkHoneypot} from '~/utils/honeypot.server.ts'
import {combineResponseInits, useIsPending} from '~/utils/misc'
import {sessionStorage} from '~/utils/session.server.ts'
import {redirectWithToast} from '~/utils/toast.server.ts'

import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'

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
			title: 'Localista | Login',
		},
		{
			name: 'og:title',
			content: 'Localista | Login',
		},
	]
}
export const handleNewSession = serverOnly$(
	async (
		{
			request,
			session,
			redirectTo,
			remember = false,
		}: {
			request: Request
			session: {userId: string; id: string; expirationDate: Date}
			redirectTo?: string
			remember?: boolean
		},
		responseInit?: ResponseInit,
	) => {
		const cookieSession = await sessionStorage.getSession(
			request.headers.get('cookie'),
		)
		cookieSession.set(sessionKey, session.id)

		return await redirectWithToast(
			safeRedirect(redirectTo),
			{
				title: 'Welcome back!',
				description: 'You have successfully logged in',
				status: 'success',
			},
			combineResponseInits(
				{
					headers: {
						'set-cookie': await sessionStorage.commitSession(cookieSession, {
							expires: remember ? session.expirationDate : undefined,
						}),
					},
				},
				responseInit,
			),
		)
	},
)

export const loader = defineLoader(async ({request}) => {
	await requireAnonymous(request)
	await requireClient(request)

	return {}
})

export const action = defineAction(async ({request}) => {
	await requireAnonymous(request)
	const client = await requireClient(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = await parseWithZod(formData, {
		schema: intent =>
			LoginSchema.transform(async (data, ctx) => {
				if (intent !== null) {
					return {...data, session: null}
				}

				if (!client) {
					ctx.addIssue({
						path: [''],
						code: z.ZodIssueCode.custom,
						message: 'This client does not exist',
					})

					return z.NEVER
				}

				const {email} = data
				const parsedEmail = parse(email)
				const domains = client.domains.map(domain => domain.domain)
				if (!parsedEmail.hostname || !domains.includes(parsedEmail.hostname)) {
					ctx.addIssue({
						path: ['email'],
						code: z.ZodIssueCode.custom,
						message: 'Invalid email or password',
					})

					return z.NEVER
				}

				const session = await login(data)
				if (!session) {
					ctx.addIssue({
						path: ['email'],
						code: z.ZodIssueCode.custom,
						message: 'Invalid email or password',
					})

					return z.NEVER
				}
				return {...data, session}
			}),
		async: true,
	})

	if (submission.status !== 'success' || !submission.value.session) {
		return json(
			{
				result: submission.reply({
					hideFields: ['password'],
				}),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {session, remember} = submission.value
	return await handleNewSession!({session, remember, request})
})

export default function Login() {
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		id: 'login-form',
		constraint: getZodConstraint(LoginSchema),
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: LoginSchema})
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<div className="w-full p-5">
			<div className="flex w-full flex-col items-center gap-6">
				<h2 className="text-center leading-9 tracking-tight text-gray-900">
					Login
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
							placeholder: 'hello@example.com',
							autoComplete: 'email',
						}}
						labelProps={{
							htmlFor: fields.email.id,
							children: 'Email',
						}}
						errors={fields.email.errors}
					/>
					<Field
						inputProps={{
							...getInputProps(fields.password, {type: 'password'}),
							placeholder: 'Enter your assword',
							type: 'password',
							autoComplete: 'current-password',
						}}
						labelProps={{
							htmlFor: fields.password.id,
							children: (
								<div className="flex items-center justify-between">
									Password
									<Link
										to="/forgot-password"
										className="underline-offset-4 text-sm font-medium"
									>
										Forgot your password?
									</Link>
								</div>
							),
						}}
						errors={fields.password.errors}
					/>
					<CheckboxField
						buttonProps={getInputProps(fields.remember, {type: 'checkbox'})}
						labelProps={{
							htmlFor: fields.remember.id,
							children: 'Remember me',
						}}
						errors={fields.remember.errors}
					/>
					<ErrorList errors={form.errors} />
					<Button
						type="submit"
						className="w-full flex gap-3 relative"
						disabled={isPending}
						variant={
							Boolean(form.errors?.length) ||
							Boolean(fields.email.errors?.length) ||
							Boolean(fields.password.errors?.length)
								? 'destructive'
								: 'primary'
						}
					>
						<span className="flex gap-2 items-center justify-center">
							Login
						</span>
						<Spinner
							active={isLoading}
							className="absolute right-3 inset-y-0 h-full"
						/>
					</Button>
				</Form>
			</div>
		</div>
	)
}
