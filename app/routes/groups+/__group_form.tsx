import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	type Contact,
	type ContactImage,
	type ContactImageVariant,
	type Group,
} from '@prisma/client'
import {type ActionFunctionArgs, type SerializeFrom} from '@remix-run/node'
import {Form, data, useActionData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {Field} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {useIsPending} from '~/utils/misc'

export const NewGroupFormSchema = z.object({
	id: z.string().optional(),
	name: z.string({message: 'Please enter a name for the group.'}),
})

export const action = serverOnly$(async function ({
	request,
}: ActionFunctionArgs) {
	const {user, client} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {
		schema: NewGroupFormSchema.transform((data, _ctx) => {
			return {
				...data,
				id: data.id || '__new_group__',
			}
		}),
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}

	const {id, name} = submission.value

	const group = await prisma.group.upsert({
		where: {id},
		create: {
			name,
			clientId: client.id,
			userId: user.id,
		},
		select: {
			name: true,
			id: true,
			_count: {
				select: {
					members: true,
				},
			},
		},
		update: {
			name,
		},
	})

	return await redirectWithToast(`/groups/${group.id}`, {
		status: 'success',
		title: `Group ${id === '__new_group__' ? 'created' : 'updated'}.`,
		description: `The group ${group.name} has been ${id === '__new_group__' ? 'created' : 'updated'} successfully.`,
	})
})

export function GroupForm({
	group,
}: {
	group?: SerializeFrom<
		Pick<Group, 'id' | 'name'> & {
			_count: {members: number}
			members: Array<{
				contact: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email'> & {
					image:
						| (Pick<ContactImage, 'id'> & {
								variants: Array<Pick<ContactImageVariant, 'url'>>
						  })
						| null
				}
			}>
		}
	>
}) {
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		id: 'new-group',
		constraint: getZodConstraint(NewGroupFormSchema),
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: NewGroupFormSchema})
		},
		defaultValue: {
			id: group?.id ?? '__new_group__',
			name: group?.name ?? '',
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<div className="w-full">
			<div className="sm:flex sm:items-start w-full">
				<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left w-full">
					<div className="mt-2 w-full">
						<Form
							{...getFormProps(form)}
							method="POST"
							action={group ? `/groups/${group.id}/edit` : '/groups/new'}
							className="w-full"
						>
							<AuthenticityTokenInput />
							<HoneypotInputs />
							{group?.id ? (
								<input {...getInputProps(fields.id, {type: 'hidden'})} />
							) : null}
							<button type="submit" className="sr-only">
								submit
							</button>
							<Field
								inputProps={{
									...getInputProps(fields.name, {type: 'text'}),
									placeholder: 'Enter a name',
								}}
								labelProps={{
									htmlFor: fields.name.id,
									children: 'Name',
								}}
								errors={fields.name.errors}
							/>
						</Form>
					</div>
				</div>
			</div>
			<div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse gap-3">
				<Button
					type="submit"
					form={form.id}
					disabled={isPending}
					className="items-center gap-3"
				>
					Save <Spinner active={isLoading} />
				</Button>
			</div>
		</div>
	)
}
