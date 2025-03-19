import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'

import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {AddContactsSchema} from '~/components/contacts/contacts_bulk_actions'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {combineHeaders, getReferrerRoute} from '~/utils/web-http/web'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const referrer = getReferrerRoute(request)
	return redirect(referrer)
}

export async function action({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const id = params.id
	invariantResponse(id, 'Group ID is required', {status: 400})

	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: AddContactsSchema})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {ids, redirectTo} = submission.value
	const group = await prisma.group.findUnique({
		where: {id, clientId: client.id},
		select: {id: true, name: true},
	})
	invariantResponse(group, 'Group not found', {status: 404})
	const searchParams =
		redirectTo && safeRedirect(redirectTo)
			? new URLSearchParams({redirectTo})
			: undefined
	const path = ['/contacts', searchParams?.toString()].filter(Boolean).join('?')
	const result = await prisma
		.$transaction(async tx => {
			return await Promise.all(
				ids.map(contactId => {
					return tx.groupMember.upsert({
						where: {
							groupId_contactId: {
								groupId: group.id,
								contactId,
							},
						},
						create: {
							groupId: group.id,
							contactId,
						},
						update: {
							groupId: group.id,
							contactId,
						},
					})
				}),
			)
		})
		.catch(async () => {
			throw await redirectWithToast(safeRedirect(path, `/groups/${group.id}`), {
				status: 'error',
				title: 'Error',
				description:
					'Something went wrong while adding your contacts to your group',
			})
		})

	const toast = {
		status: 'success',
		title: 'Contacts added to group',
		description: `${result.length} contact${result.length === 1 ? '' : 's'} added to your ${group.name} group`,
	} as const

	const groupPath = new RegExp(/^\/groups\/(?<groupId>\w+)\/?$/)
	const groupMatch = redirectTo?.match(groupPath)
	const isGroupPath = Boolean(groupMatch)
	if (redirectTo && isGroupPath) {
		return await redirectWithToast(`/groups/${id}`, toast)
	} else if (redirectTo && safeRedirect(redirectTo)) {
		return await redirectWithToast(safeRedirect(redirectTo), toast)
	}

	return redirect(safeRedirect(path, `/groups/${group.id}`), {
		headers: combineHeaders(await createToastHeaders(toast)),
	})
}
