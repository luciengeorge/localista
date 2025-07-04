import {VerificationEmail} from '@/components/emails/verification_email'
import PendingEventNotice from '@/components/events/pending-event-notice'
import {ErrorList, Field, Form} from '@/components/forms'
import {Logo} from '@/components/icons/logo'

import {Button} from '@/components/ui/button'
import {useIsPending} from '@/hooks/use-is-pending'
import {EmailSchema} from '@/utils/auth/auth-schemas'
import {requireAnonymous} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {OnboardingTypeSchema} from '@/utils/emails/schemas'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {sendEmail} from '@/utils/providers/resend.server'
import {NewEventDataStorage} from '@/utils/storage/new-event-data'
import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import intelTelInputStylesheet from 'intl-tel-input/build/css/intlTelInput.css?url'
import IntlTelInput from 'intl-tel-input/react'
import {useQueryState} from 'nuqs'
import {data, Link, redirect} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {INPUT_CLASSNAMES} from '~/app/components/ui/input'
import {Label} from '~/app/components/ui/label'
import {cn} from '~/app/utils/misc/misc'
import type {Route} from './+types/signup'
import {FIFTEEN_MINUTES} from './forgot-password'
import {prepareVerification} from './verify'
const SignupSchema = z.object({
	email: EmailSchema,
	phone: z.string(),
	redirectTo: z.string().optional(),
})

export const links: Route.LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: intelTelInputStylesheet,
		},
	]
}

export async function loader({request}: Route.LoaderArgs) {
	await requireAnonymous(request)
	return {}
}

export async function action({request}: Route.ActionArgs) {
	await requireAnonymous(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: SignupSchema.transform(async (data, ctx) => {
			const email = data.email.trim().toLowerCase()
			const existingUser = await prisma.user.findUnique({
				where: {email},
				select: {id: true},
			})
			if (existingUser) {
				ctx.addIssue({
					path: ['email'],
					message: 'Email already in use',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}
			return {...data, email}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
			headers:
				submission.status === 'error'
					? await createToastHeaders({
							status: 'error',
							title: 'Error',
							description:
								Object.values(submission.reply().error || {})
									.filter(Boolean)
									.join(',') || 'An error occurred',
						})
					: {},
		})
	}

	const {
		email,
		phone,
		redirectTo: postVerificationRedirectTo,
	} = submission.value
	const {verifyUrl, redirectTo, otp} = await prepareVerification!({
		period: FIFTEEN_MINUTES,
		request,
		type: 'onboarding',
		target: email,
		phone,
		redirectTo: postVerificationRedirectTo,
	})

	const response = await sendEmail({
		to: email,
		subject: 'Verify your email',
		react: (
			<VerificationEmail
				verificationCode={otp}
				onboardingUrl={verifyUrl.toString()}
				type={OnboardingTypeSchema.Values.signup}
			/>
		),
	})

	if (response.status === 'success') {
		return redirect(redirectTo.toString())
	} else {
		return data(
			{
				status: 'error',
				result: submission.reply({
					formErrors: ['Failed to send verification email'],
				}),
			} as const,
			{
				status: 500,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Failed to send verification email',
				}),
			},
		)
	}
}

export default function Signup({actionData}: Route.ComponentProps) {
	const showPendingEventNotice = !!new NewEventDataStorage().read()
	const [redirectTo] = useQueryState('redirectTo')
	const [form, fields] = useForm({
		constraint: getZodConstraint(SignupSchema),
		lastResult: actionData?.result,
		defaultValue: {
			redirectTo,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: SignupSchema})
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<>
			<PendingEventNotice visible={showPendingEventNotice} />
			<div className="w-full p-5">
				<div className="flex w-full flex-col items-center gap-6">
					<Logo className="size-20 [&>path.fill-secondary-300]:fill-primary" />
					<div className="flex flex-col items-center justify-center gap-3">
						<h2 className="text-center leading-9 tracking-tight text-gray-900">
							Welcome to Localista
						</h2>
						<p className="text-center">Let’s create an account.</p>
					</div>
				</div>
				<div className="w-full">
					<Form method="POST" {...getFormProps(form)}>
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
						<div className="mb-4 flex flex-col">
							<Label htmlFor="phone-short" required>
								Phone
							</Label>
							<div className="mt-2 [&>.iti]:w-full">
								<IntlTelInput
									inputProps={{
										...getInputProps(fields.phone, {type: 'text'}),
										id: 'phone-short',
										name: 'phone-short',
										placeholder: 'Enter your phone number',
										className: cn(INPUT_CLASSNAMES, 'w-full'),
									}}
									initOptions={{
										nationalMode: true,
										initialCountry: 'auto',
										formatOnDisplay: true,
										formatAsYouType: true,
										useFullscreenPopup: true,
										hiddenInput: _telInputName => ({
											phone: `phone`,
										}),
										loadUtils: () =>
											// @ts-expect-error - this is a dynamic import
											import('intl-tel-input/build/js/utils.js'),
										geoIpLookup: (success, failure) => {
											fetch('https://ipapi.co/json')
												.then(resp => resp.json())
												.then(json => {
													success(json.country_code)
												})
												.catch(failure)
										},
									}}
								/>
							</div>
						</div>
						{/* <Field
							inputProps={{
								...getInputProps(fields.phone, {type: 'text'}),
								autoFocus: true,
								placeholder: 'Enter your phone number',
								autoComplete: 'phone',
							}}
							labelProps={{
								htmlFor: fields.email.id,
								children: 'Phone',
							}}
							errors={fields.phone.errors}
						/> */}
						<input {...getInputProps(fields.redirectTo, {type: 'hidden'})} />
						<ErrorList errors={form.errors} />
						<Button
							type="submit"
							className="relative w-full"
							disabled={isPending}
							variant={
								Boolean(form.errors?.length) ||
								Boolean(fields.email.errors?.length)
									? 'destructive'
									: 'primary'
							}
							loading={isLoading}
						>
							Sign up
						</Button>
						<p>
							Already have an account?{' '}
							<Link
								to={
									redirectTo
										? `/login?redirectTo=${encodeURIComponent(redirectTo)}`
										: '/login'
								}
								className="text-sm font-medium underline-offset-4"
							>
								Login
							</Link>
						</p>
					</Form>
				</div>
			</div>
		</>
	)
}
