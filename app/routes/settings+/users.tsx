import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Form, data, useActionData, useLoaderData} from '@remix-run/react'
import {useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {VerificationEmail} from '~/components/emails/verification_email.tsx'
import {ErrorList, Field} from '~/components/forms.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {TeamMember} from '~/components/team_member.tsx'
import {Button} from '~/components/ui/button.tsx'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {UserSchema, redirectToQueryParam} from '~/utils/auth_schemas.ts'
import {requireClient} from '~/utils/client.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {sendEmail} from '~/utils/email.server.ts'
import {validatePostRequest} from '~/utils/forms.server.ts'
import {useIsPending} from '~/utils/misc'
import {createToastHeaders} from '~/utils/toast.server.ts'
import {prepareVerification} from '../_auth+/verify.tsx'

import {SentIcon, UserAdd01Icon} from '@hugeicons/react'
import {H1} from '~/components/h1.tsx'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '~/components/ui/table.tsx'
import {VerificationRow} from '~/components/verification_row.tsx'

export const tenMinutes = 10 * 60 // 10 minutes in seconds

export const meta: MetaFunction = ({matches}) => {
	const parentMeta = matches
		.filter(match => match.id === 'root')
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta => 'name' in meta && !['og:title'].includes(meta.name as string),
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
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	const {user: currentUser, client} = await requireUser(request)
	const users = await prisma.user.findMany({
		where: {client: {id: client.id}},
		select: {id: true, email: true, firstName: true, lastName: true},
	})
	const verifications = await prisma.verification.findMany({
		where: {
			clientId: client.id,
		},
		select: {id: true, target: true},
	})
	// const domain = client.domains.map(domain => domain.domain)[0]

	return {users, verifications, /*domain,*/ currentUser}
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
			// const parsedEmail = parse(data.email)
			// const domains = client.domains.map(domain => domain.domain)
			// if (!parsedEmail.hostname || !domains.includes(parsedEmail.hostname)) {
			// 	ctx.addIssue({
			// 		path: ['email'],
			// 		code: z.ZodIssueCode.custom,
			// 		message: 'The email address must belong to your organization',
			// 	})
			// 	return z.NEVER
			// }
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
			},
		)
	}

	const {email, redirectTo: postVerificationRedirectTo} = submission.value
	const {verifyUrl, otp} = await prepareVerification!({
		period: tenMinutes,
		request,
		type: 'onboarding',
		target: email,
		redirectTo: postVerificationRedirectTo,
		clientId: client.id,
	})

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

	if (response.status === 'success') {
		return data(
			{
				status: 'success',
				result: submission.reply({resetForm: true}),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'success',
					description: 'Verification email sent',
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

export default function UserSettings() {
	const {users, currentUser, verifications} = useLoaderData<typeof loader>()
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(UserSchema),
		lastResult: actionData?.result,
		onValidate({formData}) {
			const result = parseWithZod(formData, {schema: UserSchema})
			return result
		},
		shouldRevalidate: 'onBlur',
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const [open, setOpen] = useState(false)
	const ref = useRef<HTMLInputElement>(null)

	return (
		<div>
			<div className="sm:flex sm:items-center">
				<div className="sm:flex-auto">
					<H1 className="mb-10">Your team</H1>
				</div>
				<div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
					<button
						type="button"
						className="block rounded-md bg-primary-600 px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
						onClick={() => setOpen(true)}
					>
						Onboard someone
					</button>
					<Dialog open={open} onOpenChange={setOpen}>
						<DialogContent>
							<div>
								<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-100">
									<UserAdd01Icon className="size-6 text-primary" />
								</div>
								<div className="mt-3 text-center sm:mt-5">
									<DialogHeader>
										<DialogTitle className="text-center">
											Onboard someone to your organization
										</DialogTitle>
									</DialogHeader>
									<Form method="POST" {...getFormProps(form)}>
										<div className="mt-2 text-left">
											<AuthenticityTokenInput />
											<HoneypotInputs />
											<Field
												inputProps={{
													...getInputProps(fields.email, {
														type: 'email',
													}),
													autoFocus: true,
													placeholder: `john@gmail.com`,
												}}
												labelProps={{
													htmlFor: fields.email.id,
													children: 'Email',
												}}
												errors={fields.email.errors}
												ref={ref}
											/>
											<input
												{...getInputProps(fields[redirectToQueryParam], {
													type: 'hidden',
												})}
											/>

											<ErrorList errors={form.errors} />
										</div>
										<div className="mt-5 sm:mt-6 sm:grid sm:grid-flow-row-dense sm:grid-cols-2 sm:gap-3">
											<Button
												className="gap-3 inline-flex w-full justify-center rounded-md px-3 py-2 text-sm font-semibold text-white shadow-sm sm:col-start-2 sm:mt-0"
												type="submit"
												disabled={isPending}
												variant={
													Boolean(form.errors?.length) ||
													Boolean(fields.email.errors?.length)
														? 'destructive'
														: 'primary'
												}
											>
												<span className="flex gap-2 items-center justify-center">
													Onboard
												</span>
												{isLoading ? null : <SentIcon className="size-4" />}
												<Spinner active={isLoading} />
											</Button>
											<button
												type="button"
												className="mt-3 inline-flex w-full justify-center items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:col-start-1 sm:mt-0"
												onClick={() => setOpen(false)}
											>
												Cancel
											</button>
										</div>
									</Form>
								</div>
							</div>
						</DialogContent>
					</Dialog>
				</div>
			</div>
			<div className="my-8 relative flex flex-col">
				<div className="flow-root">
					<div className="inline-block min-w-full align-middle table-wrapper">
						<Table className="table-spacing w-full border-collapse">
							<TableHeader>
								<TableRow>
									<TableHead scope="col" className="th">
										Name
									</TableHead>
									<TableHead scope="col" className="th">
										EMAIL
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
								<Table className="table-spacing w-full border-collapse">
									<TableHeader>
										<TableRow>
											<TableHead scope="col" className="th">
												EMAIL
											</TableHead>
											<TableHead scope="col" className="th">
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
