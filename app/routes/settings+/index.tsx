import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {tasks as triggerTask} from '@trigger.dev/sdk/v3'
import type {fetchCrmUserId} from '~/tasks/fetch_crm_user_id'
import {z} from 'zod'
import {NameSchema} from '~/utils/auth/auth-schemas'

import {invariantResponse} from '@epic-web/invariant'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {data, useActionData, useLoaderData} from '@remix-run/react'
import {kebabCase} from 'change-case'
import {useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {ClientFieldset} from '~/components/client_fieldset'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {Field, Form} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {H1} from '~/components/ui/heading'
import {Input} from '~/components/ui/input'
import {Label} from '~/components/ui/label'
import {Separator} from '~/components/ui/separator'
import {Switch} from '~/components/ui/switch'
import {useIsPending} from '~/hooks/use-is-pending'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {NOT_ALLOWED_COMPANY_NAMES} from '../_auth+/onboarding'
import { tasks } from 'googleapis/build/src/apis/tasks'

export const ClientSchema = z.object({
	name: z.string(),
	emailAccountId: z.string().optional(),
})

const AccountSettingsSchema = z.object({
	firstName: NameSchema,
	lastName: NameSchema,
	role: z.string().transform(value => value.trim()),
	client: ClientSchema,
})

export const handle = {
	breadcrumb: 'Account',
}

export const meta: MetaFunction<typeof loader> = ({matches}) => {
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
			title: 'Account Settings | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Account Settings | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/settings`,
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
		user: {id},
	} = await requireUser(request)
	await triggerTask.trigger<typeof fetchCrmUserId>('fetch-crm-user-id', {clientId, userId: id}, {ttl: '3m', queue: {name: `fetch-crm-user-id-${id}`}, concurrencyKey: id})
	const user = await prisma.user.findUniqueOrThrow({
		where: {id},
		select: {
			id: true,
			email: true,
			firstName: true,
			lastName: true,
			role: true,
		},
	})
	const emailAccounts = await prisma.emailAccount.findMany({
		where: {
			user: {
				clientId,
			},
		},
		select: {
			id: true,
			email: true,
			user: {
				select: {
					firstName: true,
					lastName: true,
				},
			},
		},
	})
	const client = await prisma.client.findUnique({
		where: {
			id: clientId,
		},
		select: {
			id: true,
			name: true,
			defaultEmailAccountId: true,
			preferences: true,
		},
	})
	invariantResponse(client, 'Client not found', {status: 404})

	return {client, user, emailAccounts}
}
export async function action({request}: ActionFunctionArgs) {
	const {client, user} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: AccountSettingsSchema.superRefine(async (data, ctx) => {
			const companyName = data.client.name.trim()
			const notAllowedName = NOT_ALLOWED_COMPANY_NAMES.some(name =>
				companyName.match(name),
			)
			if (notAllowedName && client.slug !== 'localista') {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Company name is not allowed',
					path: ['client', 'name'],
				})
				return z.NEVER
			}
			const clientSlug = kebabCase(companyName)
			const existingClient = await prisma.client.findUnique({
				where: {slug: clientSlug, NOT: {id: client.id}},
				select: {id: true},
			})
			if (existingClient) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Company name is already taken',
					path: ['client', 'name'],
				})
				return z.NEVER
			}
			const emailAccount = data.client.emailAccountId
				? await prisma.emailAccount.findFirst({
						where: {
							id: data.client.emailAccountId,
							user: {
								clientId: client.id,
							},
						},
						select: {
							id: true,
						},
					})
				: null
			if (data.client.emailAccountId && !emailAccount) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Email account not found',
					path: ['client', 'emailAccountId'],
				})
				return z.NEVER
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
			headers: await createToastHeaders({
				status: 'error',
				title: 'Account update failed',
				description: 'Something went wrong. Please try again.',
			}),
		})
	}

	const {
		client: {name, emailAccountId},
		...userData
	} = submission.value

	await prisma
		.$transaction(async tx => {
			await tx.user.update({where: {id: user.id}, data: userData})
			await tx.client.update({
				where: {id: client.id},
				data: {
					name,
					defaultEmailAccountId: emailAccountId,
				},
			})
		})
		.catch(async e => {
			setAppsignalError(e)
			return data({status: 'error', result: submission.reply()} as const, {
				status: 500,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Account update failed',
					description: 'Something went wrong. Please try again.',
				}),
			})
		})

	return data({status: 'success', result: submission.value} as const, {
		headers: await createToastHeaders({
			status: 'success',
			title: 'Account updated',
			description: 'Your account has been updated successfully.',
		}),
	})
}

export default function AccountSettings() {
	const {client, user} = useLoaderData<typeof loader>()
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(AccountSettingsSchema),
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		defaultValue: {
			firstName: user.firstName,
			lastName: user.lastName,
			role: user.role,
			client: {
				name: client.name,
				emailAccountId: client.defaultEmailAccountId,
			},
		},
		onValidate({formData}) {
			const result = parseWithZod(formData, {schema: AccountSettingsSchema})
			return result
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const [accountOpen, setAccountOpen] = useState(false)
	const [clientOpen, setClientOpen] = useState(false)
	const [syncCrm, setSyncCrm] = useState<boolean>(
		Boolean(
			client.preferences && typeof client.preferences === 'object'
				? (client.preferences?.['syncCrm' as keyof typeof client.preferences] ??
						false)
				: false,
		),
	)

	return (
		<div>
			<H1>Account Settings</H1>
			<h3 className="text-sm text-muted-foreground font-semibold">Profile</h3>
			<Form method="POST" {...getFormProps(form)} className="mb-6">
				<div className="grid grid-cols-2 gap-3">
					<Field
						inputProps={{...getInputProps(fields.firstName, {type: 'text'})}}
						labelProps={{children: 'First name'}}
						errors={fields.firstName.errors}
					/>
					<Field
						inputProps={{...getInputProps(fields.lastName, {type: 'text'})}}
						labelProps={{children: 'Last name'}}
						errors={fields.lastName.errors}
					/>
				</div>
				<Field
					inputProps={{...getInputProps(fields.role, {type: 'text'})}}
					labelProps={{children: 'Role'}}
					errors={fields.role.errors}
				/>
				<Separator className="my-6" />
				<h3 className="text-sm text-muted-foreground font-semibold">
					Workspace
				</h3>
				<ClientFieldset config={fields.client} />
				<div className="flex items-center justify-end">
					<Button disabled={isPending}>
						Update settings <Spinner active={isLoading} />
					</Button>
				</div>
			</Form>

			<Separator className="my-6" />
			<h2>Préférences</h2>
			<Form
				method="post"
				action={`/api/preferences`}
				className="space-y-4 mb-6"
			>
				<Input
					type="hidden"
					name="syncCrm"
					value={syncCrm ? 'true' : 'false'}
				/>
				<div className="space-y-2 flex flex-row items-center justify-between">
					<div className="space-y-0.5">
						<Label>Synchronisation CRM</Label>
						<p className="text-sm text-muted-foreground">
							When enabled if editing contact imported from CRM we will also
							push the new value on your CRM
						</p>
					</div>
					<Switch
						type="submit"
						checked={syncCrm}
						onCheckedChange={setSyncCrm}
					/>
				</div>
			</Form>

			<div className="border p-6 border-destructive rounded-xl">
				<h2 className="mb-3">Danger zone</h2>
				<div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
					<div>
						<p className="font-semibold">Delete my account</p>
						<p>
							Once you delete your account, there is no going back. Please be
							certain.
						</p>
					</div>
					<ConfirmDeleteDialog
						resource="user"
						id={user.id}
						path={`/api/users/${user.id}`}
						open={accountOpen}
						setOpen={setAccountOpen}
						longPress
						title="Are you sure?"
						description="This action is irreversible and will remove all of your information from our systems. This action cannot be undone. A long press will delete the account after 3 seconds."
					/>
					<Button
						variant="destructive-outline"
						onClick={() => setAccountOpen(true)}
						type="button"
						className="w-fit ml-auto"
					>
						Delete account
					</Button>
				</div>
				<Separator className="my-6" />
				<div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
					<div>
						<p className="font-semibold">Delete this workspace</p>
						<p>
							Once you delete this workspace, there is no going back. Please be
							certain.
						</p>
					</div>
					<ConfirmDeleteDialog
						resource="client"
						id={client.id}
						path={`/api/clients/${user.id}`}
						open={clientOpen}
						setOpen={setClientOpen}
						longPress
						title="Are you sure?"
						description="This action is irreversible and will remove all of your information from our systems. This action cannot be undone. A long press will delete the workspace after 3 seconds."
					/>
					<Button
						variant="destructive-outline"
						onClick={() => setClientOpen(true)}
						type="button"
						className="w-fit ml-auto"
					>
						Delete workspace
					</Button>
				</div>
			</div>
		</div>
	)
}
