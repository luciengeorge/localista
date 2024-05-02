import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	json,
	redirect,
	type DataFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {
	Form,
	useActionData,
	useLoaderData,
	useSearchParams,
	type Params,
} from '@remix-run/react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import invariant from 'tiny-invariant'
import {z} from 'zod'
import {CheckboxField, ErrorList, Field} from '~/components/forms.tsx'
import {ProviderNameSchema} from '~/components/provider_connection_form.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {SubmitButton} from '~/components/submit_button.tsx'
import {
	authenticator,
	requireAnonymous,
	sessionKey,
	signupWithConnection,
} from '~/utils/auth.server.ts'
import {EmailSchema, NameSchema} from '~/utils/auth_schemas.ts'
import {prisma} from '~/utils/db.server.ts'
import {useIsPending} from '~/utils/misc.ts'
import {verifySessionStorage} from '~/utils/verify.server.ts'
import {type VerifyFunctionArgs} from './verify.tsx'

export const onboardingEmailSessionKey = 'onboardingEmail'
export const providerIdKey = 'providerId'
export const prefilledProfileKey = 'prefilledProfile'

const SignupFormSchema = z.object({
	email: EmailSchema,
	name: NameSchema,
	agreeToTermsOfServiceAndPrivacyPolicy: z.boolean({
		required_error: 'You must agree to the terms of service and privacy policy',
	}),
	remember: z.boolean().optional(),
	redirectTo: z.string().optional(),
})

async function requireData({
	request,
	params,
}: {
	request: Request
	params: Params
}) {
	await requireAnonymous(request)
	const verifySession = await verifySessionStorage.getSession(
		request.headers.get('cookie'),
	)
	const email = verifySession.get(onboardingEmailSessionKey)
	const providerId = verifySession.get(providerIdKey)
	const result = z
		.object({
			email: z.string(),
			providerName: ProviderNameSchema,
			providerId: z.string(),
		})
		.safeParse({email, providerName: params.provider, providerId})
	if (result.success) {
		return result.data
	} else {
		console.error(result.error)
		throw redirect('/signup')
	}
}

export async function loader({request, params}: DataFunctionArgs) {
	const {email} = await requireData({request, params})
	const cookieSession = await sessionStorage.getSession(
		request.headers.get('cookie'),
	)
	const verifySession = await verifySessionStorage.getSession(
		request.headers.get('cookie'),
	)
	const prefilledProfile = verifySession.get(prefilledProfileKey)

	const formError = cookieSession.get(authenticator.sessionErrorKey)
	if (formError) {
		return json({
			result: {
				status: 'error',
				error: {'': [formError]},
			},
		})
	}

	return json({
		email,
		...prefilledProfile,
	})
}

export async function action({request, params}: DataFunctionArgs) {
	const {email, providerId, providerName} = await requireData({
		request,
		params,
	})
	const formData = await request.formData()
	const verifySession = await verifySessionStorage.getSession(
		request.headers.get('cookie'),
	)

	const submission = await parseWithZod(formData, {
		schema: SignupFormSchema.superRefine(async (_, ctx) => {
			const existingUser = await prisma.user.findUnique({
				where: {email},
				select: {id: true},
			})
			if (existingUser) {
				ctx.addIssue({
					path: ['email'],
					code: z.ZodIssueCode.custom,
					message: 'A user already exists with this email',
				})
				return
			}
		}).transform(async data => {
			const session = await signupWithConnection({
				...data,
				email,
				providerId,
				providerName,
			})
			return {...data, session}
		}),
		async: true,
	})

	if (submission.status !== 'success' || !submission.value.session) {
		return json(
			{
				result: submission.reply({
					hideFields: ['password', 'confirmPassword'],
				}),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {session, remember, redirectTo} = submission.value

	const cookieSession = await sessionStorage.getSession(
		request.headers.get('cookie'),
	)
	cookieSession.set(sessionKey, session.id)
	const headers = new Headers()
	headers.append(
		'set-cookie',
		await sessionStorage.commitSession(cookieSession, {
			expires: remember ? session.expirationDate : undefined,
		}),
	)
	headers.append(
		'set-cookie',
		await verifySessionStorage.destroySession(verifySession),
	)

	return redirect(safeRedirect(redirectTo), {headers})
}

export async function handleVerification({
	request,
	submission,
}: VerifyFunctionArgs) {
	invariant(
		submission.status === 'success',
		'submission should be successful by now',
	)
	const verifySession = await verifySessionStorage.getSession(
		request.headers.get('cookie'),
	)
	verifySession.set(onboardingEmailSessionKey, submission.value.target)
	return redirect('/onboarding', {
		headers: {
			'set-cookie': await verifySessionStorage.commitSession(verifySession),
		},
	})
}

export const meta: MetaFunction = () => {
	return [{title: 'Setup Epic Notes Account'}]
}

export default function SignupRoute() {
	const data = useLoaderData<typeof loader>()
	const actionData = useActionData<typeof action>()
	const isPending = useIsPending()
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')

	const [form, fields] = useForm({
		id: 'signup-form',
		constraint: getZodConstraint(SignupFormSchema),
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: SignupFormSchema})
		},
		shouldRevalidate: 'onBlur',
	})

	return (
		<div className="container flex min-h-full flex-col justify-center pb-32 pt-20">
			<div className="mx-auto w-full max-w-lg">
				<div className="flex flex-col gap-3 text-center">
					<h1 className="text-h1">Welcome aboard {data.email}!</h1>
					<p className="text-body-md text-muted-foreground">
						Please enter your details.
					</p>
				</div>
				<Form
					method="POST"
					className="mx-auto min-w-[368px] max-w-sm"
					{...getFormProps(form)}
				>
					<Field
						labelProps={{htmlFor: fields.email.id, children: 'email'}}
						inputProps={{
							...getInputProps(fields.email, {type: 'text'}),
							autoComplete: 'email',
							className: 'lowercase',
						}}
						errors={fields.email.errors}
					/>
					<Field
						labelProps={{htmlFor: fields.name.id, children: 'Name'}}
						inputProps={{
							...getInputProps(fields.name, {type: 'text'}),
							autoComplete: 'name',
						}}
						errors={fields.name.errors}
					/>

					<CheckboxField
						labelProps={{
							htmlFor: fields.agreeToTermsOfServiceAndPrivacyPolicy.id,
							children:
								'Do you agree to our Terms of Service and Privacy Policy?',
						}}
						buttonProps={getInputProps(
							fields.agreeToTermsOfServiceAndPrivacyPolicy,
							{type: 'checkbox'},
						)}
						errors={fields.agreeToTermsOfServiceAndPrivacyPolicy.errors}
					/>
					<CheckboxField
						labelProps={{
							htmlFor: fields.remember.id,
							children: 'Remember me',
						}}
						buttonProps={getInputProps(fields.remember, {type: 'checkbox'})}
						errors={fields.remember.errors}
					/>

					{redirectTo ? (
						<input type="hidden" name="redirectTo" value={redirectTo} />
					) : null}

					<ErrorList errors={form.errors} id={form.errorId} />

					<div className="flex items-center justify-between gap-6">
						<SubmitButton
							className="w-full flex gap-3 mb-2"
							type="submit"
							disabled={isPending}
						>
							Create an account
							<Spinner active={isPending} />
						</SubmitButton>
					</div>
				</Form>
			</div>
		</div>
	)
}
