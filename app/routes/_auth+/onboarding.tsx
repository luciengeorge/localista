import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data, Link, redirect, useSearchParams} from 'react-router'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {CheckboxField, ErrorList, Field, Form} from '~/components/forms.tsx'
import {
	NumberOfEventsSchema,
	OnboardingFormSchema,
	TeamSizeSchema,
} from '~/utils/auth/auth-schemas.ts'
import {
	getSessionExpirationDate,
	requireAnonymous,
	sessionIdKey,
	signup,
} from '~/utils/auth/auth.server.ts'
import {sessionStorage} from '~/utils/cookies/session.server.ts'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {
	ONBOARDING_CLIENT_ID_SESSION_KEY,
	ONBOARDING_EMAIL_SESSION_KEY,
	ONBOARDING_VERIFICATION_ID_SESSION_KEY,
	verifySessionStorage,
} from '~/utils/cookies/verify.server.ts'
import {prisma} from '~/utils/data/db.server.ts'
import {type VerifyFunctionArgs} from './verify.tsx'

import {Usage} from '@prisma/client'
import {kebabCase} from 'change-case'
import {useSpinDelay} from 'spin-delay'
import PendingEventNotice from '~/components/events/pending-event-notice.tsx'
import {Logo} from '~/components/icons/logo.tsx'
import {OnboardingCarouselContent} from '~/components/onboarding_carousel_content.tsx'
import {Button} from '~/components/ui/button.tsx'
import {Carousel} from '~/components/ui/carousel.tsx'
import {useIsPending} from '~/hooks/use-is-pending.ts'
import {
	eventDataStorage,
	NEW_EVENT_DATA_COOKIE_KEY,
} from '~/utils/cookies/event.server.ts'
import {validatePostRequest} from '~/utils/forms/forms.server.ts'
import type {Route} from './+types/onboarding'

export const NOT_ALLOWED_COMPANY_NAMES = [
	/.*localista.*/i,
	/.*www.*/i,
	/.*app.*/,
	/.*email.*/,
	/.*blog.*/,
	/.*api.*/,
	/.*webhook.*/,
	/.*billing.*/,
]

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
			title: 'Localista | Onboarding',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Onboarding | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/onboarding`,
		},
	]
}

export const handleVerification = serverOnly$(
	async ({
		request,
		submission,
		clientId,
		verificationId,
	}: VerifyFunctionArgs) => {
		invariantResponse(
			submission.status === 'success',
			'submission should be successful by now',
			{status: 400},
		)
		const verifySession = await verifySessionStorage.getSession(
			request.headers.get('cookie'),
		)
		verifySession.set(ONBOARDING_EMAIL_SESSION_KEY, submission.value.target)
		verifySession.set(ONBOARDING_CLIENT_ID_SESSION_KEY, clientId)
		verifySession.set(ONBOARDING_VERIFICATION_ID_SESSION_KEY, verificationId)
		return redirect('/onboarding', {
			headers: {
				'set-cookie': await verifySessionStorage.commitSession(verifySession),
			},
		})
	},
)

const requireOnboardingInfo = serverOnly$(async (request: Request) => {
	await requireAnonymous(request)
	const verifySession = await verifySessionStorage.getSession(
		request.headers.get('cookie'),
	)
	const email = verifySession.get(ONBOARDING_EMAIL_SESSION_KEY)
	const verificationId = verifySession.get(
		ONBOARDING_VERIFICATION_ID_SESSION_KEY,
	)
	if (
		typeof email !== 'string' ||
		!email ||
		typeof verificationId !== 'string' ||
		!verificationId
	) {
		throw await redirectWithToast('/signup', {
			description: 'Please signup to continue',
			status: 'error',
		})
	}
	const clientId = verifySession.get(ONBOARDING_CLIENT_ID_SESSION_KEY)
	return {email, clientId, verificationId}
})

export async function loader({request}: Route.LoaderArgs) {
	const {email, clientId, verificationId} =
		await requireOnboardingInfo!(request)

	const requestCookie = request.headers.get('cookie')

	const eventDataStorageSession =
		await eventDataStorage.getSession(requestCookie)
	const showPendingEventNotice = !!eventDataStorageSession.get(
		NEW_EVENT_DATA_COOKIE_KEY,
	)

	const client = clientId
		? await prisma.client.findUnique({
				where: {id: clientId},
				select: {
					id: true,
					slug: true,
					name: true,
					numberOfEvents: true,
					teamSize: true,
					usage: true,
				},
			})
		: null

	const verification = await prisma.verification.findUnique({
		where: {id: verificationId},
		select: {id: true},
	})
	if (!verification) {
		throw await redirectWithToast('/signup', {
			description: 'Please signup to continue',
			status: 'error',
		})
	}

	return {email, client, verification, showPendingEventNotice}
}

export async function action({request}: Route.ActionArgs) {
	const {email, clientId} = await requireOnboardingInfo!(request)
	const formData = await validatePostRequest(request)
	const requestCookie = request.headers.get('cookie')

	const submission = await parseWithZod(formData, {
		schema: OnboardingFormSchema.superRefine(async (data, ctx) => {
			const existingUser = await prisma.user.findUnique({
				where: {email: data.email},
				select: {email: true, id: true},
			})
			const companyName = data.companyName.trim()
			const notAllowedName = NOT_ALLOWED_COMPANY_NAMES.some(name =>
				companyName.match(name),
			)
			if (!data.clientId && notAllowedName) {
				ctx.addIssue({
					path: ['companyName'],
					code: z.ZodIssueCode.custom,
					message: 'Company name is not allowed',
				})
				return z.NEVER
			}
			if (existingUser) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: 'Email is already taken',
				})
				return z.NEVER
			}

			const clientSlug = kebabCase(companyName)
			const existingClient = await prisma.client.findUnique({
				where: {slug: clientSlug},
				select: {id: true},
			})
			if (existingClient && !clientId) {
				ctx.addIssue({
					path: ['companyName'],
					message: 'Company name is already taken',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}
			const verification = await prisma.verification.findUnique({
				where: {
					id: data.verificationId,
				},
				select: {
					id: true,
				},
			})
			if (!verification) {
				ctx.addIssue({
					path: [''],
					message: 'The link you used is invalid',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}
		}).transform(async data => {
			const session = await signup({
				data,
				email,
				clientId,
				verificationId: data.verificationId,
			})
			return {...data, session}
		}),
		async: true,
	})

	if (submission.status !== 'success' || !submission.value.session) {
		return data(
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

	const authSession = await sessionStorage.getSession(requestCookie)
	authSession.set(sessionIdKey, session.id)

	const verifySession = await verifySessionStorage.getSession(requestCookie)

	const headers = new Headers()
	headers.append(
		'set-cookie',
		await sessionStorage.commitSession(authSession, {
			expires: remember ? getSessionExpirationDate() : undefined,
		}),
	)
	headers.append(
		'set-cookie',
		await verifySessionStorage.destroySession(verifySession),
	)

	const eventDataStorageSession =
		await eventDataStorage.getSession(requestCookie)
	const redirectToEventForm = !!eventDataStorageSession.get(
		NEW_EVENT_DATA_COOKIE_KEY,
	)

	return await redirectWithToast(
		redirectToEventForm ? '/events/new' : safeRedirect(redirectTo),
		{
			title: 'Sign up successful!',
			description: `Welcome ${session.user.firstName}!`,
			status: 'success',
		},
		{headers},
	)
}

export default function Onboarding({
	loaderData,
	actionData,
}: Route.ComponentProps) {
	const {email, client, verification, showPendingEventNotice} = loaderData
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')
	const [form, fields] = useForm({
		id: 'onboarding-form',
		constraint: getZodConstraint(OnboardingFormSchema),
		defaultValue: {
			redirectTo,
			email,
			usage: client?.usage || Usage.TEAM,
			teamSize: client?.teamSize || TeamSizeSchema.Values['1-3'],
			numberOfEvents:
				client?.numberOfEvents || NumberOfEventsSchema.Values['1-5'],
			companyName: client?.name,
			clientId: client?.id,
			verificationId: verification?.id,
		},
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: OnboardingFormSchema})
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<>
			<PendingEventNotice visible={showPendingEventNotice} />
			<div className="w-full">
				<Form
					method="POST"
					{...getFormProps(form)}
					className="overflow-visible flex flex-col gap-6"
				>
					<input {...getInputProps(fields.email, {type: 'hidden'})} />
					{fields.redirectTo.initialValue ? (
						<input {...getInputProps(fields.redirectTo, {type: 'hidden'})} />
					) : null}
					{fields.verificationId.initialValue ? (
						<input
							{...getInputProps(fields.verificationId, {type: 'hidden'})}
						/>
					) : null}
					{fields.clientId.initialValue ? (
						<>
							<input {...getInputProps(fields.clientId, {type: 'hidden'})} />
							{fields.companyName.initialValue ? (
								<input
									{...getInputProps(fields.companyName, {type: 'hidden'})}
								/>
							) : null}
							<input {...getInputProps(fields.usage, {type: 'hidden'})} />
							<input {...getInputProps(fields.teamSize, {type: 'hidden'})} />
							<input
								{...getInputProps(fields.numberOfEvents, {type: 'hidden'})}
							/>
							<div className="flex w-full flex-col items-center gap-6">
								<Logo className="size-20 [&>path.fill-secondary-300]:fill-primary" />
								<div className="flex flex-col items-center justify-center gap-3">
									<h2 className="text-center leading-9 tracking-tight text-gray-900 capitalize">
										Let's set you up!
									</h2>
									<p className="capitalize">first let's get to know you</p>
								</div>
							</div>
							<div>
								<Field
									inputProps={{
										...getInputProps(fields.firstName, {type: 'text'}),
										placeholder: 'Enter your firstname',
										autoComplete: 'given-name',
										autoFocus: true,
									}}
									labelProps={{
										htmlFor: fields.firstName.id,
										children: 'Firstname',
									}}
									errors={fields.firstName.errors}
								/>
								<Field
									inputProps={{
										...getInputProps(fields.lastName, {type: 'text'}),
										placeholder: 'Enter your lastname',
										autoComplete: 'family-name',
									}}
									labelProps={{
										htmlFor: fields.lastName.id,
										children: 'Lastname',
									}}
									errors={fields.lastName.errors}
								/>
								<Field
									inputProps={{
										...getInputProps(fields.role, {type: 'text'}),
										placeholder: 'Enter your role',
									}}
									labelProps={{
										htmlFor: fields.role.id,
										children: 'What is your role?',
									}}
									errors={fields.role.errors}
								/>
								<Field
									inputProps={{
										...getInputProps(fields.password, {type: 'password'}),
										placeholder: 'Enter your password',
									}}
									labelProps={{
										htmlFor: fields.password.id,
										children: 'Password',
									}}
									errors={fields.password.errors}
								/>
								<Field
									inputProps={{
										...getInputProps(fields.confirmPassword, {
											type: 'password',
										}),
										placeholder: 'Confirm your password',
									}}
									labelProps={{
										htmlFor: fields.confirmPassword.id,
										children: 'Confirm Password',
									}}
									errors={fields.confirmPassword.errors}
								/>
								<CheckboxField
									buttonProps={getInputProps(fields.remember, {
										type: 'checkbox',
									})}
									labelProps={{
										htmlFor: fields.remember.id,
										children: 'Remember me',
									}}
									errors={fields.remember.errors}
								/>
								<CheckboxField
									buttonProps={getInputProps(
										fields.agreeToTermsOfServiceAndPrivacyPolicy,
										{type: 'checkbox'},
									)}
									labelProps={{
										htmlFor: fields.agreeToTermsOfServiceAndPrivacyPolicy.id,
										children: (
											<>
												I agree to the{' '}
												<Link
													to="https://localista.ai/politique-confidentialite"
													target="_blank"
													rel="noreferrer"
													className="underline"
												>
													Terms of Service
												</Link>
											</>
										),
									}}
									errors={fields.agreeToTermsOfServiceAndPrivacyPolicy.errors}
								/>
								<ErrorList errors={form.errors} id={form.errorId} />
								<Button
									className="w-full"
									variant={
										Boolean(fields.email.errors?.length) ||
										Boolean(fields.firstName.errors?.length) ||
										Boolean(fields.lastName.errors?.length) ||
										Boolean(fields.role.errors?.length) ||
										Boolean(fields.numberOfEvents.errors?.length) ||
										Boolean(fields.companyName.errors?.length) ||
										Boolean(fields.teamSize.errors?.length) ||
										Boolean(fields.usage.errors?.length) ||
										Boolean(form.errors?.length) ||
										Boolean(fields.password.errors?.length) ||
										Boolean(fields.confirmPassword.errors?.length) ||
										Boolean(fields.remember.errors?.length) ||
										Boolean(
											fields.agreeToTermsOfServiceAndPrivacyPolicy.errors
												?.length,
										)
											? 'destructive'
											: 'primary'
									}
									disabled={isPending}
									loading={isLoading}
								>
									Register now
								</Button>
							</div>
						</>
					) : (
						<Carousel className="flex flex-col gap-6" opts={{watchDrag: false}}>
							<OnboardingCarouselContent
								form={form}
								fields={fields}
								client={client}
							/>
						</Carousel>
					)}
				</Form>
			</div>
		</>
	)
}
