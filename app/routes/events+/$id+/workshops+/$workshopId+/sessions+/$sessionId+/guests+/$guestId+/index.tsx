import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import * as QrCode from 'qrcode'
import GuestSheetContents from '~/components/guest-sheet-contents'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
		user,
	} = await requireUser(request)
	const {guestId, workshopId, sessionId} = params
	invariantResponse(guestId, 'Guest ID is required', {status: 400})
	invariantResponse(sessionId, 'Session ID is required', {status: 400})
	invariantResponse(workshopId, 'Workshop ID is required', {status: 400})

	const guest = await prisma.guest.findUnique({
		where: {
			id: guestId,
			...(user.admin ? {} : {contact: {clientId}}),
		},
		select: {
			id: true,
			eventId: true,
			notes: true,
			rating: true,
			rsvp: true,
			reviewStatus: true,
			leadType: true,
			consentedToTermsAt: true,
			consentedToMarketingAt: true,
			event: {
				select: {id: true, type: true, waitlistEnabledAt: true},
			},
			contact: {
				omit: {createdAt: true, updatedAt: true, clientId: true},
				select: {
					owner: {
						select: {
							firstName: true,
							lastName: true,
						},
					},
				},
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
	invariantResponse(guest, 'Guest not found', {status: 404})

	const customFields = await prisma.customField.findMany({
		where: {clientId},
		select: {
			id: true,
			name: true,
			label: true,
			datatype: true,
			defaultData: true,
		},
	})

	const miniGuestForms = guest
		? await prisma.miniGuestForm.findMany({
				where: {eventId: guest.eventId},
				select: {
					id: true,
					title: true,
				},
			})
		: null

	const session = await prisma.workshopSession.findUnique({
		where: {id: sessionId, workshop: {id: workshopId}},
		select: {
			id: true,
			workshopId: true,
			workshop: {
				select: {
					eventId: true,
				},
			},
			endedAt: true,
			attendances: {
				select: {
					guest: {
						select: {
							id: true,
						},
					},
				},
			},
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	const sessionEnded = session.endedAt !== null
	const isAttending = session.attendances.some(
		attendance => attendance.guest.id === guestId,
	)
	const checkedIn = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
	)
	const checkedOut = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
	)

	const qrCodeUrl = await QrCode.toDataURL(guest.id)
	const guestListFieldInfos = await getGuestlistFieldInfos(guest.eventId)

	return {
		guest: {
			...guest,
			checkedIn,
			checkedOut,
			pending: !checkedIn && !checkedOut,
			qrCodeUrl,
		},
		event: guest.event,
		customFields,
		contact: guest.contact,
		guestListFieldInfos,
		session,
		isAttending,
		sessionEnded,
		miniGuestForms,
		eventId: session.workshop.eventId,
	}
}

export default function GuestPane() {
	const loaderData = useLoaderData<typeof loader>()

	return <GuestSheetContents loaderData={loaderData} workshopsMode />
}
