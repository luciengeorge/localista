import {CheckmarkCircle01Icon, MultiplicationSignIcon} from '@hugeicons/react'
import {useFetcher, useLoaderData, useNavigate} from '@remix-run/react'
import {useState} from 'react'

import * as QrCode from 'qrcode'
import {
	Sheet,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {cn} from '~/utils/misc'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {ContactAvatar} from '~/components/contact_avatar'

import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {prisma} from '~/utils/db.server'

import {GuestAbout} from '~/components/guest_details_sheet/guest_about'
import {Button} from '~/components/ui/button'
import {type action as toggleGuestAction} from '~/routes/api+/workshop_sessions+/$id.toggle_guest'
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
		sessionId,
		isAttending,
		sessionEnded,
	}
}

export default function GuestDetails() {
	const navigate = useNavigate()
	const {
		guest,
		contact,
		guestListFieldInfos,
		sessionId,
		isAttending,
		sessionEnded,
	} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(true)

	const breakpoint = useBreakpoint()

	const csrfToken = useAuthenticityToken()
	const guestAttendanceFetcher = useFetcher<typeof toggleGuestAction>()
	async function toggleGuestAttendance(guestId: string) {
		if (guestAttendanceFetcher.state === 'idle') {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('guestId', guestId)
			guestAttendanceFetcher.submit(formData, {
				action: `/api/workshop_sessions/${sessionId}/toggle_guest`,
				method: 'POST',
			})
		}
	}

	return (
		<Sheet
			open={open}
			onOpenChange={open => {
				if (!open) {
					setOpen(false)
					navigate('../', {
						preventScrollReset: true,
					})
				}
			}}
		>
			<SheetContent
				className="bg-white rounded-t-3xl md:rounded-none height-85 md:fullscreen flex flex-col p-6"
				side={breakpoint.md ? 'right' : 'bottom'}
				forceMount
			>
				<SheetHeader className="flex items-center gap-x-2">
					<ContactAvatar contact={contact} className="size-12" />
					<SheetTitle>{`${contact.firstName} ${contact.lastName}`}</SheetTitle>
					<img src={guest.qrCodeUrl} alt="Guest QR code" className="size-32" />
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
						variant="outline"
						type="button"
						disabled={guestAttendanceFetcher.state !== 'idle'}
						onClick={() => toggleGuestAttendance(guest.id)}
						className={cn(
							'group',
							isAttending
								? '!text-green-600 !bg-green-100 !border-green-600'
								: 'border border-primary',
						)}
					>
						{isAttending ? (
							<span className="flex items-center gap-x-3">
								{sessionEnded ? 'Attended' : 'Attending'} Workshop
								<MultiplicationSignIcon className="text-muted group-hover:text-destructive size-4 transition-colors" />
							</span>
						) : (
							<span className="flex items-center gap-x-3">
								Mark as {sessionEnded ? 'Attended' : 'Attending'} Workshop
								<CheckmarkCircle01Icon className="text-muted group-hover:text-primary size-4" />
							</span>
						)}
					</Button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	)
}
