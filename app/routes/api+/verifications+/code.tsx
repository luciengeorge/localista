import {parseWithZod} from '@conform-to/zod'
import {
	data,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {VerificationEmail} from '~/components/emails/verification_email'
import {prepareVerification} from '~/routes/_auth+/verify'
import {THREE_DAYS} from '~/routes/settings+/members'
import {
	TARGET_QUERY_PARAM,
	TYPE_QUERY_PARAM,
	VerificationTypeSchema,
} from '~/utils/auth/auth-schemas'
import {requireAnonymous} from '~/utils/auth/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {sendEmail} from '~/utils/providers/resend.server'

export const NewCodeSchema = z.object({
	target: z.string(),
	type: VerificationTypeSchema,
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireAnonymous(request)
	return redirect('/login')
}

export async function action({request}: ActionFunctionArgs) {
	await requireAnonymous(request)
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: NewCodeSchema.transform(async (data, ctx) => {
			const verification = await prisma.verification.findUnique({
				where: {
					target_type: {
						target: data.target,
						type: data.type,
					},
				},
				select: {
					id: true,
					clientId: true,
					target: true,
					type: true,
				},
			})

			if (!verification) {
				ctx.addIssue({
					path: ['target'],
					message: 'Verification not found',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}

			return {verification, ...data}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
			headers: await createToastHeaders({
				status: 'error',
				title: 'Something went wrong',
				description: 'Please ask for a new invitation',
			}),
		})
	}

	const {verification, target, type} = submission.value
	const {verifyUrl, otp} = await prepareVerification!({
		period: THREE_DAYS,
		request,
		type: 'onboarding',
		target: verification.target,
		clientId: verification.clientId || undefined,
	})

	const response = await sendEmail({
		to: verification.target,
		subject: 'Verify your email address',
		react: (
			<VerificationEmail
				onboardingUrl={verifyUrl.toString()}
				verificationCode={otp}
				type="signup"
			/>
		),
	})

	if (response.status === 'success') {
		const searchParams = new URLSearchParams()
		searchParams.set(TARGET_QUERY_PARAM, target)
		searchParams.set(TYPE_QUERY_PARAM, type)

		return await redirectWithToast(`/verify?${searchParams.toString()}`, {
			status: 'success',
			title: 'Verification email sent',
			description: `We've sent a verification email to ${verification.target}`,
		})
	} else {
		return data(
			{
				status: 'error',
				result: submission.reply({
					formErrors: [response.error.message],
				}),
			} as const,
			{
				status: 400,
			},
		)
	}
}
