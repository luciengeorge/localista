import {CheckmarkCircle01Icon, MultiplicationSignIcon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {ContactAvatar} from '~/components/contact_avatar'
import {type loader as sessionLoader} from '~/routes/events+/$id+/workshops+/$workshopId+/sessions.$sessionId+/route'
import {cn} from '~/utils/misc'
import {Button} from './ui/button'

type SessionLoaderReturnType = Awaited<ReturnType<typeof sessionLoader>>
type GuestType = SessionLoaderReturnType['guests'][number]

export function WorkshopGuestCard({
	eventId,
	sessionId,
	workshopId,
	guest,
	sessionEnded,
	attending,
	disabled,
	toggleGuestAttendance,
}: {
	eventId: string
	sessionId: string
	workshopId: string
	guest: GuestType
	sessionEnded: boolean
	attending: boolean
	disabled: boolean
	toggleGuestAttendance: (guestId: string) => void
}) {
	return (
		<div
			key={guest.id}
			className="relative w-full flex items-center justify-between gap-x-3 hover:bg-accent p-4"
		>
			<Link
				to={`/events/${eventId}/workshops/${workshopId}/sessions/${sessionId}/guest/${guest.id}`}
				key={guest.id}
				preventScrollReset
				className="absolute w-full h-full"
			>
				<span className="sr-only">View</span>
			</Link>
			<div className="flex items-center gap-x-2">
				<ContactAvatar contact={guest.contact} className="max-sm:size-10" />
				<p className="text-lg">{`${guest.contact.firstName} ${guest.contact.lastName}`}</p>
			</div>
			<div className="flex flex-col items-end sm:flex-row sm:items-center gap-x-1">
				<Button
					variant="outline"
					type="button"
					size="xs"
					disabled={disabled}
					onClick={() => toggleGuestAttendance(guest.id)}
					className={cn(
						'relative z-10 group flex items-center gap-x-2 !text-xs',
						attending
							? '!text-green-600 !bg-green-100 !border-green-600'
							: 'border border-primary',
					)}
				>
					{attending ? (
						<>
							{sessionEnded ? 'Attended' : 'Attending'}
							<MultiplicationSignIcon className="text-muted group-hover:text-destructive size-4 transition-colors" />
						</>
					) : (
						<>
							Mark as {sessionEnded ? 'Attended' : 'Attending'}
							<CheckmarkCircle01Icon className="text-muted group-hover:text-primary size-4" />
						</>
					)}
				</Button>
			</div>
		</div>
	)
}
