import {parseWithZod} from '@conform-to/zod'
import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {validateCSRF} from '~/utils/cookies/csrf.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'

const DeleteContactsSchema = z.object({
	ids: z.array(z.string()),
})

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const contacts = await prisma.contact.findMany({
		where: {
			client: {
				id: client.id,
			},
		},
		select: {
			id: true,
			firstName: true,
			lastName: true,
		},
	})

	return {contacts}
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)

	const submission = parseWithZod(formData, {schema: DeleteContactsSchema})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
			headers: await createToastHeaders({
				status: 'error',
				title: 'Something went wrong',
				description: "we couldn't delete your contacts",
			}),
		})
	}

	const {ids} = submission.value

	const result = await prisma.contact
		.deleteMany({
			where: {
				id: {
					in: ids,
				},
			},
		})
		.catch(async e => {
			setAppsignalError(e)
			throw await redirectWithToast(`/contacts`, {
				status: 'error',
				title: 'Error',
				description: 'Something went wrong while deleting your contacts',
			})
		})
	return await redirectWithToast('/contacts', {
		status: 'success',
		title: 'Contacts deleted',
		description: `${result.count} contact${
			result.count === 1 ? '' : 's'
		} deleted`,
	})
}
