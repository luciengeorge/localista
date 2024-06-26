import {parseWithZod} from '@conform-to/zod'
import {
	json,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {redirectWithToast} from '~/utils/toast.server'

export const GroupMemberSchema = z.object({
	id: z.string(),
	firstName: z.string(),
	lastName: z.string(),
})

export const NewGroupFormSchema = z.object({
	name: z.string({message: 'Please enter a name for the group.'}),
	members: z.array(GroupMemberSchema),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireClient(request)
	await requireUser(request)

	return redirect('/contacts')
}

export async function action({request}: ActionFunctionArgs) {
	const client = await requireClient(request)
	const user = await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: NewGroupFormSchema.superRefine((data, _ctx) => {
			return {
				...data,
				members: data.members || [],
			}
		}),
	})

	if (submission.status !== 'success') {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}

	const {name, members} = submission.value

	const group = await prisma.group.create({
		data: {
			name,
			clientId: client.id,
			userId: user.id,
			members: {
				createMany: {
					data: members.map(member => ({
						contactId: member.id,
					})),
				},
			},
		},
		select: {
			name: true,
			_count: {
				select: {
					members: true,
				},
			},
		},
	})

	return await redirectWithToast('/groups', {
		status: 'success',
		title: 'Group created.',
		description: `The group ${group.name} has been created successfully with ${group._count.members === 0 ? 'no' : group._count.members} member${group._count.members === 1 ? '' : 's'}.`,
	})
}
