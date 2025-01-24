import {
	CheckmarkCircle01Icon,
	MultiplicationSignIcon,
	PencilEdit02Icon,
} from '@hugeicons/react'
import {useFetcher, useLoaderData} from '@remix-run/react'

import * as QrCode from 'qrcode'
import {SheetFooter, SheetHeader, SheetTitle} from '~/components/ui/sheet'
import {cn} from '~/utils/misc'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {ContactAvatar} from '~/components/contact_avatar'

import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {prisma} from '~/utils/db.server'

import {useQueryState} from 'nuqs'
import {GuestAbout} from '~/components/guest_details_sheet/guest_about'
import {Button, buttonVariants} from '~/components/ui/button'
import Link from '~/components/ui/link'
import {useIsMobile} from '~/hooks/use_mobile'
import {type action as toggleGuestAction} from '~/routes/api+/workshop_sessions+/$id.toggleGuest'
import {serialize} from '~/routes/events+/$id+/guests'
import {requireUser} from '~/utils/auth.server'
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
										where: {contactId: guestId},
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
	invariantResponse(guest, 'Guest not found', {status: 404})

	const session = await prisma.workshopSession.findUnique({
		where: {id: sessionId, workshop: {id: workshopId}},
		select: {
			id: true,
			workshopId: true,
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
		contact: guest.contact,
		guestListFieldInfos,
		session,
		isAttending,
		sessionEnded,
	}
}

export default function GuestDetails() {
	const {
		guest,
		contact,
		guestListFieldInfos,
		session,
		isAttending,
		sessionEnded,
	} = useLoaderData<typeof loader>()
	const isMobile = useIsMobile()
	const [query] = useQueryState('q')
	const csrfToken = useAuthenticityToken()
	const guestAttendanceFetcher = useFetcher<typeof toggleGuestAction>()
	async function toggleGuestAttendance(guestId: string) {
		if (guestAttendanceFetcher.state === 'idle') {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('guestId', guestId)
			guestAttendanceFetcher.submit(formData, {
				action: `/api/workshop_sessions/${session.id}/toggleGuest`,
				method: 'POST',
			})
		}
	}

	return (
		<>
			<SheetHeader className="flex items-center gap-x-2">
				<div className="flex md:flex-col items-center gap-x-2 md:justify-between w-full">
					<div className="flex items-center gap-x-2 md:flex-col">
						<ContactAvatar contact={contact} className="size-12" />
						<SheetTitle>
							{`${contact.firstName} ${contact.lastName}`}
						</SheetTitle>
					</div>
					<div className="flex md:flex-col items-center gap-x-2">
						<Link
							to={`/events/${guest.eventId}/workshops/${session.workshopId}/sessions/${session.id}/guests/${guest.id}/edit${serialize(
								{
									q: query,
								},
							)}`}
							size={isMobile ? 'icon' : 'default'}
							className={cn(
								buttonVariants({variant: 'default'}),
								'order-1 md:order-2',
								{'!p-0': isMobile},
							)}
						>
							{isMobile ? (
								<>
									<PencilEdit02Icon className="size-4" />
									<span className="sr-only">Edit</span>
								</>
							) : (
								'Edit'
							)}
						</Link>
					</div>
				</div>
			</SheetHeader>
			<GuestAbout
				guest={guest}
				eventId={guest.eventId}
				contact={contact}
				guestListFieldInfos={guestListFieldInfos}
				hideControls
			/>
			<SheetFooter className="pt-2 border-t border-muted !flex-col gap-y-2">
				<Button
					variant={isAttending ? 'success' : 'primary'}
					type="button"
					disabled={guestAttendanceFetcher.state !== 'idle'}
					onClick={() => toggleGuestAttendance(guest.id)}
					className="group"
				>
					{isAttending ? (
						<span className="flex items-center gap-x-3">
							{sessionEnded ? 'Attended' : 'Attending'} Workshop
							<MultiplicationSignIcon className="size-4" />
						</span>
					) : (
						<span className="flex items-center gap-x-3">
							Mark as {sessionEnded ? 'Attended' : 'Attending'} Workshop
							<CheckmarkCircle01Icon className="size-4" />
						</span>
					)}
				</Button>
			</SheetFooter>
		</>
	)
}
