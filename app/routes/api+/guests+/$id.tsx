import {invariantResponse} from '@epic-web/invariant'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import * as QrCode from 'qrcode'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {getReferrerRoute} from '~/utils/misc'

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
			...(user.admin ? {} : {contact: {clientId: client.id}}),
		},
		select: {
			id: true,
			eventId: true,
			conversations: {
				select: {
					id: true,
					user: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
					number: true,
					startedAt: true,
					endedAt: true,
					notes: {
						select: {
							id: true,
							createdAt: true,
							updatedAt: true,
							body: true,
							guestConversation: {
								select: {
									id: true,
									number: true,
									user: {
										select: {
											id: true,
											firstName: true,
											lastName: true,
										},
									},
								},
							},
						},
						orderBy: {createdAt: 'desc'},
					},
				},
				orderBy: {startedAt: 'desc'},
			},
			contact: {
				omit: {createdAt: true, updatedAt: true, clientId: true},
				include: {
					client: {
						select: {
							customFields: {
								select: {
									id: true,
									label: true,
									name: true,
									datatype: true,
									defaultData: true,
									contactCustomFields: {
										where: {contactId: id},
										select: {
											id: true,
											data: true,
											customFieldId: true,
											contactId: true,
										},
									},
								},
							},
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
	const qrCodeUrl = await QrCode.toDataURL(guest.id)

	return data({
		status: 'success',
		guest: {
			...guest,
			qrCodeUrl,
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
}
