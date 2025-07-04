import PendingEventNotice from '@/components/events/pending-event-notice.tsx'
import {ErrorList, Form} from '@/components/forms.tsx'
import {MailIcon} from '@/components/icons/mail-icon.tsx'
import {InputErrorWrapper} from '@/components/input_error_wrapper.tsx'
import {Button} from '@/components/ui/button.tsx'
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSeparator,
	InputOTPSlot,
} from '@/components/ui/input-otp.tsx'
import {Label} from '@/components/ui/label.tsx'
import {useIsPending} from '@/hooks/use-is-pending.ts'
import {
	NewCodeSchema,
	type action as newCodeAction,
} from '@/routes/api+/verifications+/code.tsx'
import {
	CODE_QUERY_PARAM,
	REDIRECT_TO_QUERY_PARAM,
	TARGET_QUERY_PARAM,
	TYPE_QUERY_PARAM,
	VerifySchema,
	type VerificationTypes,
} from '@/utils/auth/auth-schemas.ts'
import {requireAnonymous} from '@/utils/auth/auth.server.ts'
import {
	createToastHeaders,
	redirectWithToast,
} from '@/utils/cookies/toast.server.ts'
import {prisma} from '@/utils/data/db.server.ts'
import {validatePostRequest} from '@/utils/forms/forms.server.ts'
import {NewEventDataStorage} from '@/utils/storage/new-event-data.ts'
import {getDomainUrl} from '@/utils/web-http/web.ts'
import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
	type Submission,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {generateTOTP, verifyTOTP} from '@epic-web/totp'
import {add} from 'date-fns'
import {REGEXP_ONLY_DIGITS} from 'input-otp'
import {useRef} from 'react'
import {data, useFetcher, useSearchParams} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import type {Route} from './+types/verify'
import {handleVerification as handleOnboardingVerification} from './onboarding.tsx'
import {handleVerification as handleResetPasswordVerification} from './reset-password.tsx'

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
			title: 'Verify your Email | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Verify your Email | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/verify`,
		},
	]
}

export function getRedirectToUrl({
	request,
	type,
	target,
	phone,
	redirectTo,
}: {
	request: Request
	type: VerificationTypes
	target: string
	phone: string
	redirectTo?: string
}) {
	const redirectToUrl = new URL(`${getDomainUrl(request)}/verify`)
	redirectToUrl.searchParams.set(TYPE_QUERY_PARAM, type)
	redirectToUrl.searchParams.set(TARGET_QUERY_PARAM, target)
	redirectToUrl.searchParams.set('phone', phone)
	if (redirectTo) {
		redirectToUrl.searchParams.set(REDIRECT_TO_QUERY_PARAM, redirectTo)
	}
	return redirectToUrl
}

export const prepareVerification = serverOnly$(
	async ({
		period,
		request,
		type,
		target,
		phone,
		redirectTo: postVerificationRedirectTo,
		clientId,
	}: {
		period: number
		request: Request
		type: VerificationTypes
		target: string
		phone: string
		redirectTo?: string
		clientId?: string
	}) => {
		const verifyUrl = getRedirectToUrl({
			request,
			type,
			target,
			phone,
			redirectTo: postVerificationRedirectTo,
		})
		const redirectTo = new URL(verifyUrl.toString())
		console.log('prepareVerification redirect', verifyUrl)

		const {otp, ...verificationConfig} = generateTOTP({
			algorithm: 'SHA256',
			period,
		})

		const verificationData = {
			type,
			target,
			clientId,
			...verificationConfig,
			expiresAt: add(new Date(), {seconds: verificationConfig.period}),
			lastUsedAt: null,
		}
		await prisma.verification.upsert({
			where: {target_type: {target, type}},
			create: verificationData,
			update: verificationData,
		})

		verifyUrl.searchParams.set(CODE_QUERY_PARAM, otp)

		return {otp, redirectTo, verifyUrl}
	},
)

export type VerifyFunctionArgs = {
	request: Request
	submission: Submission<z.infer<typeof VerifySchema>>
	body: FormData | URLSearchParams
	verificationId: string
	clientId?: string | null
}

export const isCodeValid = serverOnly$(
	async ({
		code,
		type,
		target,
	}: {
		code: string
		type: VerificationTypes
		target: string
	}) => {
		// ? To allow fake email signups in DEV
		if (code === '123456' && process.env.NODE_ENV === 'development') {
			return true
		}

		const verification = await prisma.verification.findUnique({
			where: {
				target_type: {target, type},
				lastUsedAt: null,
				OR: [{expiresAt: {gt: new Date()}}, {expiresAt: null}],
			},
			select: {
				algorithm: true,
				secret: true,
				period: true,
				charSet: true,
				expiresAt: true,
			},
		})
		if (!verification) return false

		const result = verifyTOTP({
			otp: code,
			secret: verification.secret,
			algorithm: verification.algorithm,
			period: verification.period,
			charSet: verification.charSet,
		})
		if (!result) return false

		return true
	},
)

const validateRequest = serverOnly$(
	async (request: Request, body: URLSearchParams | FormData) => {
		const submission = await parseWithZod(body, {
			schema: VerifySchema.superRefine(async (data, ctx) => {
				const codeIsValid = await isCodeValid!({
					code: data[CODE_QUERY_PARAM],
					type: data[TYPE_QUERY_PARAM],
					target: data[TARGET_QUERY_PARAM],
				})
				if (!codeIsValid) {
					ctx.addIssue({
						path: ['code'],
						code: z.ZodIssueCode.custom,
						message: 'Code is either expired or invalid',
					})
					return z.NEVER
				}
			}),
			async: true,
		})

		if (submission.status !== 'success') {
			const result = submission.reply()
			return data(
				{
					status: 'error',
					result,
				} as const,
				{
					status: submission.status === 'error' ? 400 : 200,
					headers:
						submission.status === 'error'
							? await createToastHeaders({
									status: 'error',
									title: 'Error',
									description:
										Object.values(result.error || {})
											.filter(Boolean)
											.join(',') || 'An error occurred',
								})
							: {},
				},
			)
		}

		const {value: submissionValue} = submission

		const verification = await prisma.verification.update({
			where: {
				target_type: {
					target: submissionValue[TARGET_QUERY_PARAM],
					type: submissionValue[TYPE_QUERY_PARAM],
				},
			},
			data: {
				lastUsedAt: new Date(),
			},
			select: {
				id: true,
				clientId: true,
			},
		})

		switch (submissionValue[TYPE_QUERY_PARAM]) {
			case 'onboarding': {
				return handleOnboardingVerification!({
					request,
					body,
					submission,
					clientId: verification.clientId,
					verificationId: verification.id,
				})
			}
			case 'reset_password': {
				return handleResetPasswordVerification!({
					request,
					body,
					submission,
					verificationId: verification.id,
				})
			}
		}
	},
)

export async function loader({request}: Route.LoaderArgs) {
	await requireAnonymous(request)

	if (!request.method.match(/^GET$/i)) {
		return data({status: 'idle', result: {}} as const)
	}

	const params = new URL(request.url).searchParams
	const type = params.get('type')
	const target = params.get('target')
	const phone = params.get('phone')

	if (
		typeof type !== 'string' ||
		!type ||
		typeof target !== 'string' ||
		!target ||
		typeof phone !== 'string' ||
		!phone
	) {
		throw await redirectWithToast('/signup', {
			description: 'Invalid verification link',
			status: 'error',
		})
	}

	if (!params.has(CODE_QUERY_PARAM)) {
		return {
			status: 'idle',
			result: {
				initialValue: Object.fromEntries(params) as Record<string, string>,
				error: {} as Record<string, Array<string>>,
			},
		}
	}

	return validateRequest!(request, params)
}

export async function action({request}: Route.ActionArgs) {
	await requireAnonymous(request)

	const formData = await validatePostRequest(request)

	return validateRequest!(request, formData)
}

export default function Verify({loaderData, actionData}: Route.ComponentProps) {
	const showPendingEventNotice = !!new NewEventDataStorage().read()
	const [searchParams] = useSearchParams()
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const target = searchParams.get(TARGET_QUERY_PARAM) ?? ''
	const phone = searchParams.get('phone') ?? ''
	const [form, fields] = useForm({
		id: 'verify-form',
		constraint: getZodConstraint(VerifySchema),
		lastResult: actionData?.result || loaderData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: VerifySchema})
		},
		defaultValue: {
			[CODE_QUERY_PARAM]: searchParams.get(CODE_QUERY_PARAM) ?? '',
			[TARGET_QUERY_PARAM]: target,
			phone,
			[TYPE_QUERY_PARAM]: searchParams.get(TYPE_QUERY_PARAM) ?? '',
		},
	})
	const [newCodeForm, newCodeFields] = useForm({
		id: 'new-code-form',
		constraint: getZodConstraint(NewCodeSchema),
		defaultValue: {
			target: target,
			type: searchParams.get(TYPE_QUERY_PARAM) ?? '',
		},
	})
	const code = useInputControl(fields[CODE_QUERY_PARAM])
	const formRef = useRef<HTMLFormElement>(null)
	const fetcher = useFetcher<typeof newCodeAction>()

	return (
		<>
			<PendingEventNotice visible={showPendingEventNotice} />
			<div className="flex w-full flex-col items-center gap-6">
				<MailIcon className="size-26" />
				<div className="flex flex-col items-center justify-center gap-3">
					<h2 className="text-center leading-9 tracking-tight text-gray-900">
						You've got mail
					</h2>
					<p className="text-center">
						We've sent an email to {target}, click on the link in the email or
						enter the code below to verify your account.
					</p>
				</div>
			</div>

			<div className="w-full">
				<Form method="POST" {...getFormProps(form)} ref={formRef}>
					<div className="flex items-center justify-center">
						<Label
							className="text-center"
							htmlFor={fields[CODE_QUERY_PARAM].id}
						>
							Enter your code
						</Label>
					</div>
					<div className="mt-2 flex items-center justify-center">
						<InputOTP
							autoFocus
							maxLength={6}
							onChange={code.change}
							pattern={REGEXP_ONLY_DIGITS}
							onComplete={() => formRef.current?.submit()}
							{...getInputProps(fields[CODE_QUERY_PARAM], {type: 'text'})}
						>
							<InputOTPGroup>
								<InputOTPSlot index={0} />
								<InputOTPSlot index={1} />
								<InputOTPSlot index={2} />
							</InputOTPGroup>
							<InputOTPSeparator />
							<InputOTPGroup>
								<InputOTPSlot index={3} />
								<InputOTPSlot index={4} />
								<InputOTPSlot index={5} />
							</InputOTPGroup>
						</InputOTP>
					</div>
					<InputErrorWrapper>
						<ErrorList errors={fields[CODE_QUERY_PARAM].errors} />
					</InputErrorWrapper>
					<ErrorList errors={form.errors} />
					<input
						{...getInputProps(fields[TARGET_QUERY_PARAM], {type: 'hidden'})}
					/>
					<input {...getInputProps(fields.phone, {type: 'hidden'})} />
					<input
						{...getInputProps(fields[TYPE_QUERY_PARAM], {type: 'hidden'})}
					/>
					<input
						{...getInputProps(fields[REDIRECT_TO_QUERY_PARAM], {
							type: 'hidden',
						})}
					/>
					<div className="flex items-center justify-between gap-6 pt-3">
						<Button
							className="w-full"
							type="submit"
							disabled={isPending}
							variant={
								Boolean(form.errors?.length) ||
								Boolean(fields.code.errors?.length)
									? 'destructive'
									: 'primary'
							}
							loading={isLoading}
						>
							Verify
						</Button>
					</div>
				</Form>
				<div className="flex items-center justify-between gap-1">
					<span>Didn't receive a code?</span>
					<fetcher.Form
						{...getFormProps(newCodeForm)}
						method="POST"
						action="/api/verifications/code"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<input {...getInputProps(newCodeFields.target, {type: 'hidden'})} />
						<input {...getInputProps(newCodeFields.type, {type: 'hidden'})} />
						<Button
							type="submit"
							variant="link"
							className="p-0"
							loading={fetcher.state === 'submitting'}
						>
							receive a new code
						</Button>
					</fetcher.Form>
				</div>
			</div>
		</>
	)
}
