import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@vercel/remix'
import {requireUser} from '~/utils/auth.server'
import {combineHeaders, getReferrerRoute} from '~/utils/misc'

import {invariantResponse} from '@epic-web/invariant'
import {unstable_data as data} from '@remix-run/react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {contactsCookieKey, contactsStorage} from '~/utils/crm.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders, redirectWithToast} from '~/utils/toast.server'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)
	const referrer = getReferrerRoute(request)
	return redirect(referrer)
})

export const action = defineAction(async ({request, params}) => {
	const {client} = await requireUser(request)
	const id = params.id
	invariantResponse(id, 'Group ID is required', {status: 400})

	const formData = await validatePostRequest(request)

	const group = await prisma.group.findUnique({
		where: {id, clientId: client.id},
		select: {id: true, name: true},
	})
	invariantResponse(group, 'Group not found', {status: 404})

	const contactsSession = await contactsStorage.getSession(
		request.headers.get('cookie'),
	)
	const contactIds = (
		contactsSession.get(contactsCookieKey)
			? JSON.parse(contactsSession.get(contactsCookieKey))
			: []
	) as Array<string>

	const referrer = getReferrerRoute(request)
	const result = await prisma.groupMember
		.createMany({
			data: contactIds.map(contactId => ({
				groupId: group.id,
				contactId: contactId,
			})),
		})
		.catch(async () => {
			throw await redirectWithToast(
				safeRedirect(referrer, `/groups/${group.id}`),
				{
					status: 'error',
					title: 'Error',
					description:
						'Something went wrong while adding your contacts to your group',
				},
			)
		})
	const redirectTo = formData.get('redirectTo')
	const toast = {
		status: 'success',
		title: 'Contacts added to group',
		description: `${result.count} contact${result.count === 1 ? '' : 's'} added to your ${group.name} group`,
	} as const

	if (redirectTo && safeRedirect(redirectTo)) {
		return await redirectWithToast(safeRedirect(redirectTo), toast, {
			headers: {
				'set-cookie': await contactsStorage.destroySession(contactsSession),
			},
		})
	}

	return data(safeRedirect(referrer, `/groups/${group.id}`), {
		headers: combineHeaders(await createToastHeaders(toast), {
			'set-cookie': await contactsStorage.destroySession(contactsSession),
		}),
	})
})
