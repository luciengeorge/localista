import {invariantResponse} from '@epic-web/invariant'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getReferrerRoute} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

export const loader = defineLoader(async ({request, params}) => {
	await requireUser(request)
	const guestId = params.id
	invariantResponse(guestId, 'No guest id provided', {status: 400})

	const guest = await prisma.guest.findUnique({
		where: {id: guestId},
		select: {id: true, eventId: true},
	})
	invariantResponse(guest, 'Guest not found', {status: 404})

	return redirect(`/events+/${guest.eventId}/guests`)
})

export const action = defineAction(async ({request, params}) => {
	await requireUser(request)
	const guestId = params.id
	invariantResponse(guestId, 'No guest id provided', {status: 400})

	const referrer = getReferrerRoute(request)

	await prisma.guest
		.delete({
			where: {id: guestId},
			select: {id: true},
		})
		.catch(async () => {
			throw await redirectWithToast(referrer, {
				status: 'error',
				title: 'Failed to delete guest',
				description:
					'An error occurred while deleting the guest. Please try again.',
			})
		})
	return await redirectWithToast(referrer, {
		status: 'success',
		title: 'Guest deleted',
		description: 'Guest deleted successfully.',
	})
})
