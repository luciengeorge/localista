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
import {useActionData, useLoaderData, useSearchParams} from '@remix-run/react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {Form} from '~/components/forms.tsx'
import {
	getSessionExpirationDate,
	requireAnonymous,
	sessionKey,
	signup,
} from '~/utils/auth.server.ts'
import {OnboardingFormSchema, TeamSizeSchema} from '~/utils/auth_schemas.ts'
import {prisma} from '~/utils/db.server.ts'
import {sessionStorage} from '~/utils/session.server.ts'
import {redirectWithToast} from '~/utils/toast.server.ts'
import {
	onboardingClientIdSessionKey,
	onboardingEmailSessionKey,
	verifySessionStorage,
} from '~/utils/verify.server.ts'
import {type VerifyFunctionArgs} from './verify.tsx'

import {Usage} from '@prisma/client'
import {OnboardingCarouselContent} from '~/components/onboarding_carousel_content.tsx'
import {Carousel} from '~/components/ui/carousel.tsx'
import {validatePostRequest} from '~/utils/forms.server.ts'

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
			title: 'Localista | Onboarding',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Onboarding | Localista',
		},
	]
}

export const handleVerification = serverOnly$(
	async ({request, submission, clientId}: VerifyFunctionArgs) => {
		invariantResponse(
			submission.status === 'success',
			'submission should be successful by now',
			{status: 400},
		)
		const verifySession = await verifySessionStorage.getSession(
			request.headers.get('cookie'),
		)
		verifySession.set(onboardingEmailSessionKey, submission.value.target)
		verifySession.set(onboardingClientIdSessionKey, clientId)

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
	const email = verifySession.get(onboardingEmailSessionKey)
	if (typeof email !== 'string' || !email) {
		throw await redirectWithToast('/signup', {
			description: 'Please signup to continue',
			status: 'error',
		})
	}
	const clientId = verifySession.get(onboardingClientIdSessionKey)
	return {email, clientId}
})

export async function loader({request}: LoaderFunctionArgs) {
	const {email, clientId} = await requireOnboardingInfo!(request)

	return {email, clientId}
}

export async function action({request}: ActionFunctionArgs) {
	const {email} = await requireOnboardingInfo!(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: OnboardingFormSchema.superRefine(async (data, ctx) => {
			const existingUser = await prisma.user.findUnique({
				where: {email: data.email},
				select: {email: true, id: true},
			})

			if (existingUser) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: 'Email is already taken',
				})
				return z.NEVER
			}
		}).transform(async data => {
			const session = await signup({...data, email})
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

	const cookieSession = await sessionStorage.getSession(
		request.headers.get('cookie'),
	)
	cookieSession.set(sessionKey, session.id)
	const verifySession = await verifySessionStorage.getSession(
		request.headers.get('cookie'),
	)
	const headers = new Headers()
	headers.append(
		'set-cookie',
		await sessionStorage.commitSession(cookieSession, {
			expires: remember ? getSessionExpirationDate() : undefined,
		}),
	)
	headers.append(
		'set-cookie',
		await verifySessionStorage.destroySession(verifySession),
	)

	return await redirectWithToast(
		safeRedirect(redirectTo),
		{
			description: `Welcome, ${session.user.email}!`,
			status: 'success',
		},
		{headers},
	)
}

export default function Onboarding() {
	const actionData = useActionData<typeof action>()
	const {email} = useLoaderData<typeof loader>()
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')
	const [form, fields] = useForm({
		id: 'onboarding-form',
		constraint: getZodConstraint(OnboardingFormSchema),
		defaultValue: {
			redirectTo,
			email,
			usage: Usage.TEAM,
			teamSize: TeamSizeSchema.Values['1-3'],
		},
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: OnboardingFormSchema})
		},
	})

	return (
		<>
			<div className="w-full">
				<Form
					method="POST"
					{...getFormProps(form)}
					className="overflow-visible flex flex-col gap-6"
				>
					<input {...getInputProps(fields.email, {type: 'hidden'})} />
					<Carousel className="flex flex-col gap-6">
						<OnboardingCarouselContent form={form} fields={fields} />
					</Carousel>
				</Form>
			</div>
		</>
	)
}
