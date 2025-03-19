import {invariantResponse} from '@epic-web/invariant'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {getReferrerRoute} from '~/utils/web-http/web'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client, user} = await requireUser(request)

	const id = params.id
	if (!id) {
		return data(
			{
				status: 'error',
				message: 'Guest ID is required',
				guest: null,
				user,
			} as const,
			{
				status: 400,
			},
		)
	}

	const guest = await prisma.guest.findUnique({
		where: {
			id,
			contact: {
				clientId: client.id,
			},
		},
		select: {
			id: true,
			eventId: true,
			notes: true,
			rating: true,
			consentedToTermsAt: true,
			consentedToMarketingAt: true,
			contact: {
				omit: {createdAt: true, updatedAt: true, clientId: true},
				include: {
					contactCustomFields: {
						select: {
							id: true,
							data: true,
							customFieldId: true,
							contactId: true,
						},
					},
					image: {
						select: {
							id: true,
							variants: {
								select: {url: true},
							},
						},
					},
					contactTags: {
						select: {
							id: true,
							tag: {
								select: {
									id: true,
									name: true,
								},
							},
						},
					},
				},
			},
			eventCheckIns: {
				select: {
					id: true,
					checkedInAt: true,
					checkedOutAt: true,
				},
			},
		},
	})
	if (!guest) {
		return data(
			{status: 'error', message: 'Guest not found', guest: null, user} as const,
			{
				status: 404,
			},
		)
	}

	const checkedIn = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
	)
	const checkedOut = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
	)

	return data({
		status: 'success',
		guest: {
			...guest,
			checkedIn,
			checkedOut,
			pending: !checkedIn && !checkedOut,
		},
		user,
	} as const)
}

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const guestId = params.id
	invariantResponse(guestId, 'No guest id provided', {status: 400})

	const referrer = getReferrerRoute(request)
	try {
		const guest = await prisma.guest.delete({
			where: {id: guestId},
			select: {id: true, contact: {select: {firstName: true, lastName: true}}},
		})

		return await redirectWithToast(referrer, {
			status: 'success',
			title: 'Guest removed',
			description: `${guest.contact.firstName} ${guest.contact.lastName} was removed from the guest list.`,
		})
	} catch {
		throw await redirectWithToast(referrer, {
			status: 'error',
			title: 'Failed to delete guest',
			description:
				'An error occurred while removing the guest from the guest list. Please try again.',
		})
	}
}
