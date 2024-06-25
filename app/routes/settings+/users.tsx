import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	Dialog,
	DialogPanel,
	DialogTitle,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import {PaperAirplaneIcon} from '@heroicons/react/24/solid'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Form, useActionData, useLoaderData} from '@remix-run/react'
import {Fragment, useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {parse} from 'tldts'
import {z} from 'zod'
import {Button} from '~/components/button.tsx'
import {VerificationEmail} from '~/components/emails/verification_email.tsx'
import {ErrorList, Field} from '~/components/forms.tsx'
import {TeamAddIcon} from '~/components/icons/team_add_icon.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {User} from '~/components/user.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {UserSchema, redirectToQueryParam} from '~/utils/auth_schemas.ts'
import {requireClient} from '~/utils/client.server.ts'
import {validateCSRF} from '~/utils/csrf.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {sendEmail} from '~/utils/email.server.ts'
import {checkHoneypot} from '~/utils/honeypot.server.ts'
import {useIsPending} from '~/utils/misc.ts'
import {createToastHeaders} from '~/utils/toast.server.ts'
import {prepareVerification} from '../_auth+/verify.tsx'

export const tenMinutes = 10 * 60 // 10 minutes in seconds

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
			title: 'Users',
		},
		{
			name: 'og:title',
			content: 'Users',
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	const currentUser = await requireUser(request)
	const client = await requireClient(request)
	const users = await prisma.user.findMany({
		where: {client: {id: client.id}},
		select: {id: true, email: true, name: true},
	})
	const domain = client.domains.map(domain => domain.domain)[0]

	return json({users, domain, currentUser})
}

export async function action({request}: ActionFunctionArgs) {
	const client = await requireClient(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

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
			const parsedEmail = parse(data.email)
			const domains = client.domains.map(domain => domain.domain)
			if (!parsedEmail.hostname || !domains.includes(parsedEmail.hostname)) {
				ctx.addIssue({
					path: ['email'],
					code: z.ZodIssueCode.custom,
					message: 'The email address must be from your organization',
				})
				return z.NEVER
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return json(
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
	})

	const response = await sendEmail({
		to: email,
		subject: 'Verify your email address',
		react: (
			<VerificationEmail
				onboardingUrl={verifyUrl.toString()}
				verificationCode={otp}
			/>
		),
	})

	if (response.status === 'success') {
		return json(
			{
				result: {},
			},
			{
				headers: await createToastHeaders({
					status: 'success',
					description: 'Verification email sent',
				}),
			},
		)
	} else {
		return json(
			{
				result: submission.reply({
					formErrors: [response.error.message],
				}),
			},
			{
				status: 500,
			},
		)
	}
}

export default function UserSettings() {
	const {users, domain, currentUser} = useLoaderData<typeof loader>()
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
					<h2 className="heading">Events</h2>
				</div>
				<div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
					<button
						type="button"
						className="block rounded-md bg-primary-600 px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
						onClick={() => setOpen(true)}
					>
						Onboard someone
					</button>
					<Transition show={open} as={Fragment}>
						<Dialog
							className="relative z-50"
							initialFocus={ref}
							onClose={setOpen}
						>
							<TransitionChild
								as={Fragment}
								enter="ease-out duration-300"
								enterFrom="opacity-0"
								enterTo="opacity-100"
								leave="ease-in duration-200"
								leaveFrom="opacity-100"
								leaveTo="opacity-0"
							>
								<div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
							</TransitionChild>

							<div className="fixed inset-0 z-10 w-screen overflow-y-auto">
								<div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
									<TransitionChild
										as={Fragment}
										enter="ease-out duration-300"
										enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
										enterTo="opacity-100 translate-y-0 sm:scale-100"
										leave="ease-in duration-200"
										leaveFrom="opacity-100 translate-y-0 sm:scale-100"
										leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
									>
										<DialogPanel className="relative transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
											<div>
												<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-100">
													<TeamAddIcon />
												</div>
												<div className="mt-3 text-center sm:mt-5">
													<DialogTitle
														as="h3"
														className="text-base font-semibold leading-6 text-gray-900"
													>
														Onboard someone to your organization
													</DialogTitle>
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
																	placeholder: `john@${domain}`,
																}}
																labelProps={{
																	htmlFor: fields.email.id,
																	children: 'Email',
																}}
																errors={fields.email.errors}
																ref={ref}
															/>
															<input
																{...getInputProps(
																	fields[redirectToQueryParam],
																	{
																		type: 'hidden',
																	},
																)}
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
																{isLoading ? null : (
																	<PaperAirplaneIcon className="size-4" />
																)}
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
										</DialogPanel>
									</TransitionChild>
								</div>
							</div>
						</Dialog>
					</Transition>
				</div>
			</div>
			<div className="mt-8 flow-root px-4 sm:px-6 lg:px-8">
				<div className="-mx-4 -my-2 sm:-mx-6 lg:-mx-8">
					<div className="inline-block min-w-full py-2 align-middle">
						<table className="min-w-full border-separate border-spacing-0">
							<thead>
								<tr>
									<th
										scope="col"
										className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 pl-4 pr-3 backdrop-blur backdrop-filter sm:pl-6 lg:pl-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
									>
										Name
									</th>
									<th
										scope="col"
										className="sticky top-0 z-10 hidden border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter lg:table-cell px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
									>
										EMAIL
									</th>
									<th
										scope="col"
										className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 pl-3 pr-4 backdrop-blur backdrop-filter sm:pr-6 lg:pr-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500"
									>
										<span className="sr-only">Revoke</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{users.map((user, index) => (
									<User
										key={user.id}
										user={user}
										total={users.length}
										index={index}
										currentUser={currentUser}
									/>
								))}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</div>
	)
}
