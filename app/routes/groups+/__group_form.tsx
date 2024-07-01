import {parseWithZod} from '@conform-to/zod'
import {json, type ActionFunctionArgs} from '@remix-run/node'
import {serverOnly$} from 'vite-env-only'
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
	id: z.string().optional(),
	name: z.string({message: 'Please enter a name for the group.'}),
	members: z.array(GroupMemberSchema),
})

export const action = serverOnly$(async ({request}: ActionFunctionArgs) => {
	const client = await requireClient(request)
	const user = await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: NewGroupFormSchema.transform((data, _ctx) => {
			return {
				...data,
				id: data.id || '__new_group__',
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

	const {id, name, members} = submission.value

	const group = await prisma.group.upsert({
		where: {id},
		create: {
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
		update: {
			name,
			members: {
				deleteMany: {
					contactId: {
						notIn: members.map(member => member.id),
					},
				},
				createMany: {
					data: members.map(member => ({
						contactId: member.id,
					})),
				},
			},
		},
	})

	return await redirectWithToast('/groups', {
		status: 'success',
		title: `Group ${id === '__new_group__' ? 'created' : 'updated'}.`,
		description: `The group ${group.name} has been ${id === '__new_group__' ? 'created' : 'updated'} successfully with ${group._count.members === 0 ? 'no' : group._count.members} member${group._count.members === 1 ? '' : 's'}.`,
	})
})
