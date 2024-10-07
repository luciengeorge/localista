import {
	unstable_data as data,
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {contactsCookieKey, contactsStorage} from '~/utils/crm.server'
import {prisma} from '~/utils/db.server'
import {redirectWithToast} from '~/utils/toast.server'

export const loader = defineLoader(async ({request}) => {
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

	return data({contacts})
})

export const action = defineAction(async ({request}) => {
	await requireUser(request)

	const contactsSession = await contactsStorage.getSession(
		request.headers.get('cookie'),
	)
	const contactIds = (
		contactsSession.get(contactsCookieKey)
			? JSON.parse(contactsSession.get(contactsCookieKey))
			: []
	) as Array<string>

	const result = await prisma.contact
		.deleteMany({
			where: {
				id: {
					in: contactIds,
				},
			},
		})
		.catch(async () => {
			throw await redirectWithToast(`/contacts`, {
				status: 'error',
				title: 'Error',
				description: 'Something went wrong while deleting your contacts',
			})
		})
	return await redirectWithToast(
		'/contacts',
		{
			status: 'success',
			title: 'Contacts deleted',
			description: `${result.count} contact${
				result.count === 1 ? '' : 's'
			} deleted`,
		},
		{
			headers: {
				'set-cookie': await contactsStorage.destroySession(contactsSession),
			},
		},
	)
})
