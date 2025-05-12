import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useQueryState} from 'nuqs'
import {data, Link} from 'react-router'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {useSpinDelay} from 'spin-delay'
import {parse} from 'tldts'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {CheckboxField, ErrorList, Field, Form} from '~/components/forms.tsx'
import {Logo} from '~/components/icons/logo'
import {Button} from '~/components/ui/button.tsx'
import {useIsPending} from '~/hooks/use-is-pending'
import {LoginSchema} from '~/utils/auth/auth-schemas'
import {login, requireAnonymous, sessionIdKey} from '~/utils/auth/auth.server'
import {
	eventDataStorage,
	NEW_EVENT_DATA_COOKIE_KEY,
} from '~/utils/cookies/event.server'
import {sessionStorage} from '~/utils/cookies/session.server.ts'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {combineResponseInits} from '~/utils/web-http/web'
import type {Route} from './+types/login'

export const meta: Route.MetaFunction = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Login | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Login | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/login`,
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
		cookieSession.set(sessionIdKey, session.id)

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

export async function loader({request}: Route.LoaderArgs) {
	await requireAnonymous(request)

	return {}
}

export async function action({request}: Route.ActionArgs) {
	await requireAnonymous(request)
	const formData = await validatePostRequest(request)
	const requestCookie = request.headers.get('cookie')

	const submission = await parseWithZod(formData, {
		schema: intent =>
			LoginSchema.transform(async (data, ctx) => {
				if (intent !== null) {
					return {...data, session: null}
				}

				const {email} = data
				const parsedEmail = parse(email)
				if (!parsedEmail.hostname) {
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
		return data(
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

	const {session, remember, redirectTo} = submission.value
	const eventDataStorageSession =
		await eventDataStorage.getSession(requestCookie)
	const redirectToEventForm = !!eventDataStorageSession.get(
		NEW_EVENT_DATA_COOKIE_KEY,
	)

	return await handleNewSession!({
		session,
		remember,
		request,
		redirectTo: redirectToEventForm ? '/events/new' : redirectTo,
	})
}

export default function Login({actionData}: Route.ComponentProps) {
	const [redirectTo] = useQueryState('redirectTo')
	const [form, fields] = useForm({
		id: 'login-form',
		constraint: getZodConstraint(LoginSchema),
		defaultValue: {
			redirectTo,
		},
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
				<Logo className="size-20 [&>path.fill-secondary-300]:fill-primary" />
				<h2 className="text-center leading-9 tracking-tight text-gray-900">
					Login
				</h2>
			</div>
			<div className="w-full">
				<Form method="POST" {...getFormProps(form)}>
					<input {...getInputProps(fields.redirectTo, {type: 'hidden'})} />
					<Field
						inputProps={{
							...getInputProps(fields.email, {type: 'email'}),
							autoFocus: true,
							placeholder: 'Enter your email',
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
							placeholder: 'Enter your password',
							type: 'password',
							autoComplete: 'current-password',
							required: false,
						}}
						labelProps={{
							htmlFor: fields.password.id,
							children: (
								<div className="flex items-center justify-between">
									<span>
										Password{' '}
										<abbr
											title="required"
											className="no-underline text-primary text-lg"
										>
											*
										</abbr>
									</span>
									<Link
										to="/forgot-password"
										className="underline-offset-4 text-sm font-medium focus-visible:outline-primary"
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
						className="w-full relative"
						disabled={isPending}
						loading={isLoading}
						variant={
							Boolean(form.errors?.length) ||
							Boolean(fields.email.errors?.length) ||
							Boolean(fields.password.errors?.length)
								? 'destructive'
								: 'primary'
						}
					>
						Login
					</Button>
					<p>
						Don't have an account?{' '}
						<Link
							to={
								redirectTo
									? `/signup?redirectTo=${encodeURIComponent(redirectTo)}`
									: '/signup'
							}
							className="underline-offset-4 text-sm font-medium"
						>
							Sign up
						</Link>
					</p>
				</Form>
			</div>
		</div>
	)
}
