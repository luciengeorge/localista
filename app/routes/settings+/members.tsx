import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {data, useActionData, useLoaderData} from '@remix-run/react'
import {useRef} from 'react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {VerificationEmail} from '~/components/emails/verification_email.tsx'
import {ErrorList, Field, Form} from '~/components/forms.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {TeamMember} from '~/components/team_member.tsx'
import {Button} from '~/components/ui/button.tsx'
import {REDIRECT_TO_QUERY_PARAM, UserSchema} from '~/utils/auth/auth-schemas.ts'
import {requireUser} from '~/utils/auth/auth.server.ts'
import {requireClient} from '~/utils/client/client.server.ts'
import {createToastHeaders} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/data/db.server.ts'
import {validatePostRequest} from '~/utils/forms/forms.server.ts'
import {sendEmail} from '~/utils/providers/resend.server.ts'
import {prepareVerification} from '../_auth+/verify.tsx'

import {SentIcon} from '@hugeicons/react'
import {InputErrorWrapper} from '~/components/input_error_wrapper.tsx'
import {H1} from '~/components/ui/heading.tsx'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '~/components/ui/table.tsx'
import {VerificationRow} from '~/components/verification_row.tsx'
import {useIsPending} from '~/hooks/use-is-pending.ts'

export const THREE_DAYS = 60 * 60 * 24 * 3 // 3 days in seconds

export const handle = {
	breadcrumb: 'Member Access',
}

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
			title: 'Users | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Users | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/settings/members`,
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	const {user: currentUser, client} = await requireUser(request)
	const users = await prisma.user.findMany({
		where: {client: {id: client.id}},
		select: {
			id: true,
			email: true,
			firstName: true,
			lastName: true,
			role: true,
		},
	})
	const verifications = await prisma.verification.findMany({
		where: {
			clientId: client.id,
			lastUsedAt: null,
		},
		select: {id: true, target: true, expiresAt: true},
	})

	return {users, verifications, currentUser}
}

export async function action({request}: ActionFunctionArgs) {
	const client = await requireClient(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: UserSchema.superRefine(async (data, ctx) => {
			const existingUser = await prisma.user.findUnique({
				where: {email: data.email},
				select: {id: true},
			})
			if (existingUser) {
				ctx.addIssue({
					path: ['email'],
					code: z.ZodIssueCode.custom,
					message: 'A user with this email address already exists',
				})
				return z.NEVER
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {email, redirectTo: postVerificationRedirectTo} = submission.value
	const {verifyUrl, otp} = await prepareVerification!({
		period: THREE_DAYS,
		request,
		type: 'onboarding',
		target: email,
		redirectTo: postVerificationRedirectTo,
		clientId: client.id,
	})
	console.log('verifyUrl', verifyUrl)
	console.log('otp', otp)

	const response = await sendEmail({
		to: email,
		subject: 'Verify your email address',
		react: (
			<VerificationEmail
				onboardingUrl={verifyUrl.toString()}
				verificationCode={otp}
				type="onboarding"
			/>
		),
	})
	console.log('sendEmailResponse', JSON.stringify(response, null, 2))
	if (response.status === 'success') {
		return data(
			{
				status: 'success',
				result: submission.reply({resetForm: true}),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'success',
					title: 'Verification email sent',
					description: `We've sent a verification email to ${email}`,
				}),
			},
		)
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

export default function MembersSettings() {
	const {users, currentUser, verifications} = useLoaderData<typeof loader>()
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(UserSchema),
		lastResult: actionData?.status === 'error' ? actionData.result : undefined,
		onValidate({formData}) {
			const result = parseWithZod(formData, {schema: UserSchema})
			return result
		},
		shouldRevalidate: 'onBlur',
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const ref = useRef<HTMLInputElement>(null)

	return (
		<div>
			<H1>Your team</H1>
			<Form method="POST" {...getFormProps(form)}>
				<div className="flex items-end justify-between gap-3">
					<div className="grow">
						<Field
							inputProps={{
								...getInputProps(fields.email, {
									type: 'email',
								}),
								autoFocus: true,
								placeholder: 'Use their email address',
							}}
							labelProps={{
								htmlFor: fields.email.id,
								children: 'Onboard someone on your team',
							}}
							ref={ref}
							errorWrapperClassName="!h-0 !p-0 hidden"
						/>
						<input
							{...getInputProps(fields[REDIRECT_TO_QUERY_PARAM], {
								type: 'hidden',
							})}
						/>
					</div>

					<Button
						type="submit"
						disabled={isPending}
						className="order-2"
						variant={
							Boolean(form.errors?.length) ||
							Boolean(fields.email.errors?.length)
								? 'destructive'
								: 'primary'
						}
					>
						Onboard
						{isLoading ? null : <SentIcon className="size-4" />}
						<Spinner active={isLoading} />
					</Button>
				</div>
				<InputErrorWrapper>
					<ErrorList errors={fields.email.errors} />
				</InputErrorWrapper>
				<ErrorList errors={form.errors} />
			</Form>

			<div className="my-8 relative flex flex-col">
				<div className="flow-root">
					<div className="inline-block min-w-full align-middle table-wrapper">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead scope="col" className="th uppercase">
										name
									</TableHead>
									<TableHead scope="col" className="th uppercase">
										email
									</TableHead>
									<TableHead scope="col" className="th uppercase">
										role
									</TableHead>
									<TableHead scope="col" className="th">
										<span className="sr-only">Revoke</span>
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{users.map(user => (
									<TeamMember
										key={user.id}
										user={user}
										currentUser={currentUser}
									/>
								))}
							</TableBody>
						</Table>
					</div>
				</div>
			</div>
			{verifications.length > 0 ? (
				<>
					<h2>Pending Invitations</h2>
					<div className="my-8 relative flex flex-col">
						<div className="flow-root">
							<div className="inline-block min-w-full align-middle table-wrapper">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead scope="col" className="th uppercase">
												email
											</TableHead>
											<TableHead scope="col" className="th uppercase">
												<span className="sr-only">Revoke</span>
											</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{verifications.map(verification => (
											<VerificationRow
												verification={verification}
												key={verification.id}
											/>
										))}
									</TableBody>
								</Table>
							</div>
						</div>
					</div>
				</>
			) : null}
		</div>
	)
}
