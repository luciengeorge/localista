import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
	type Submission,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {generateTOTP, verifyTOTP} from '@epic-web/totp'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {
	data,
	useActionData,
	useFetcher,
	useSearchParams,
} from '@remix-run/react'
import {REGEXP_ONLY_DIGITS} from 'input-otp'
import {useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import mailAssetUrl from '~/assets/images/mail.svg'
import {ErrorList, Form} from '~/components/forms.tsx'
import {InputErrorWrapper} from '~/components/input_error_wrapper.tsx'
import {Label} from '~/components/label.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {Button} from '~/components/ui/button.tsx'
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSeparator,
	InputOTPSlot,
} from '~/components/ui/input-otp.tsx'
import {PROD_DOMAIN} from '~/root.tsx'
import {
	NewCodeSchema,
	type action as newCodeAction,
} from '~/routes/api+/verifications+/code.tsx'
import {requireAnonymous} from '~/utils/auth.server.ts'
import {
	VerifySchema,
	codeQueryParam,
	redirectToQueryParam,
	targetQueryParam,
	typeQueryParam,
	type VerificationTypes,
} from '~/utils/auth_schemas.ts'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {validatePostRequest} from '~/utils/forms.server.ts'
import {getDomainUrl, useIsPending} from '~/utils/misc'
import {handleVerification as handleOnboardingVerification} from './onboarding.tsx'
import {handleVerification as handleResetPasswordVerification} from './reset-password.tsx'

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
			content: `${PROD_DOMAIN}/verify`,
		},
	]
}

export function getRedirectToUrl({
	request,
	type,
	target,
	redirectTo,
}: {
	request: Request
	type: VerificationTypes
	target: string
	redirectTo?: string
}) {
	const redirectToUrl = new URL(`${getDomainUrl(request)}/verify`)
	redirectToUrl.searchParams.set(typeQueryParam, type)
	redirectToUrl.searchParams.set(targetQueryParam, target)
	if (redirectTo) {
		redirectToUrl.searchParams.set(redirectToQueryParam, redirectTo)
	}
	return redirectToUrl
}

export const prepareVerification = serverOnly$(
	async ({
		period,
		request,
		type,
		target,
		redirectTo: postVerificationRedirectTo,
		clientId,
	}: {
		period: number
		request: Request
		type: VerificationTypes
		target: string
		redirectTo?: string
		clientId?: string
	}) => {
		const verifyUrl = getRedirectToUrl({
			request,
			type,
			target,
			redirectTo: postVerificationRedirectTo,
		})
		const redirectTo = new URL(verifyUrl.toString())

		const {otp, ...verificationConfig} = generateTOTP({
			algorithm: 'SHA256',
			period,
		})

		const verificationData = {
			type,
			target,
			clientId,
			...verificationConfig,
			expiresAt: new Date(Date.now() + verificationConfig.period * 1000),
		}
		await prisma.verification.upsert({
			where: {target_type: {target, type}},
			create: verificationData,
			update: verificationData,
		})

		verifyUrl.searchParams.set(codeQueryParam, otp)

		return {otp, redirectTo, verifyUrl}
	},
)

export type VerifyFunctionArgs = {
	request: Request
	submission: Submission<z.infer<typeof VerifySchema>>
	body: FormData | URLSearchParams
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
		const verification = await prisma.verification.findUnique({
			where: {
				target_type: {target, type},
				OR: [{expiresAt: {gt: new Date()}}, {expiresAt: null}],
			},
			select: {algorithm: true, secret: true, period: true, charSet: true},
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
					code: data[codeQueryParam],
					type: data[typeQueryParam],
					target: data[targetQueryParam],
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
			return data(
				{
					result: submission.reply(),
				},
				{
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
				},
			)
		}

		const {value: submissionValue} = submission

		const verification = await prisma.verification.delete({
			where: {
				target_type: {
					target: submissionValue[targetQueryParam],
					type: submissionValue[typeQueryParam],
				},
			},
			select: {
				clientId: true,
			},
		})

		switch (submissionValue[typeQueryParam]) {
			case 'onboarding': {
				return handleOnboardingVerification!({
					request,
					body,
					submission,
					clientId: verification.clientId,
				})
			}
			case 'reset_password': {
				return handleResetPasswordVerification!({request, body, submission})
			}
		}
	},
)

export async function loader({request}: LoaderFunctionArgs) {
	await requireAnonymous(request)

	const params = new URL(request.url).searchParams
	const type = params.get('type')
	const target = params.get('target')

	if (
		typeof type !== 'string' ||
		!type ||
		typeof target !== 'string' ||
		!target
	) {
		throw await redirectWithToast('/signup', {
			description: 'Invalid verification link',
			status: 'error',
		})
	}

	if (!params.has(codeQueryParam)) {
		return {
			status: 'idle',
			submission: {
				intent: '',
				payload: Object.fromEntries(params) as Record<string, string>,
				error: {} as Record<string, Array<string>>,
			},
		}
	}
	return validateRequest!(request, params)
}

export async function action({request}: ActionFunctionArgs) {
	await requireAnonymous(request)

	const formData = await validatePostRequest(request)

	return validateRequest!(request, formData)
}

export default function Verify() {
	const [searchParams] = useSearchParams()
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const actionData = useActionData<typeof action>()
	const target = searchParams.get(targetQueryParam) ?? ''
	const [form, fields] = useForm({
		id: 'verify-form',
		constraint: getZodConstraint(VerifySchema),
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: VerifySchema})
		},
		defaultValue: {
			[codeQueryParam]: searchParams.get(codeQueryParam) ?? '',
			[targetQueryParam]: target,
			[typeQueryParam]: searchParams.get(typeQueryParam) ?? '',
		},
	})
	const [newCodeForm, newCodeFields] = useForm({
		id: 'new-code-form',
		constraint: getZodConstraint(NewCodeSchema),
		defaultValue: {
			target: target,
			type: searchParams.get(typeQueryParam) ?? '',
		},
	})
	const code = useInputControl(fields[codeQueryParam])
	const formRef = useRef<HTMLFormElement>(null)
	const fetcher = useFetcher<typeof newCodeAction>()

	return (
		<>
			<div className="flex w-full flex-col items-center gap-6">
				<img src={mailAssetUrl} alt="Mail" className="size-26" />
				<div className="flex flex-col gap-3 items-center justify-center">
					<h2 className="text-center leading-9 tracking-tight text-gray-900">
						You've got mail
					</h2>
					<p className="text-center">
						We’ve sent an email to {target}, click on the link in the email to
						verify your account.
					</p>
				</div>
			</div>

			<div className="w-full">
				<Form method="POST" {...getFormProps(form)} ref={formRef}>
					<div className="flex items-center justify-center">
						<Label className="text-center" htmlFor={fields[codeQueryParam].id}>
							Enter your code
						</Label>
					</div>
					<div className="flex items-center justify-center mt-2">
						<InputOTP
							autoFocus
							maxLength={6}
							onChange={code.change}
							pattern={REGEXP_ONLY_DIGITS}
							onComplete={() => formRef.current?.submit()}
							{...getInputProps(fields[codeQueryParam], {type: 'text'})}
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
						<ErrorList errors={fields[codeQueryParam].errors} />
					</InputErrorWrapper>
					<ErrorList errors={form.errors} />
					<input
						{...getInputProps(fields[targetQueryParam], {type: 'hidden'})}
					/>
					<input {...getInputProps(fields[typeQueryParam], {type: 'hidden'})} />
					<input
						{...getInputProps(fields[redirectToQueryParam], {type: 'hidden'})}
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
						>
							<span className="flex gap-2 items-center justify-center">
								Verify
							</span>{' '}
							<Spinner active={isLoading} />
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
						<Button type="submit" variant="link" className="p-0">
							receive a new code
						</Button>
					</fetcher.Form>
				</div>
			</div>
		</>
	)
}
