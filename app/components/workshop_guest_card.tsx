import {ContactAvatar} from '@/components/contacts/contact-avatar'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {type loader as sessionLoader} from '@/routes/events+/$id+/$workshopType+/$workshopId+/sessions+/$sessionId+/route'
import {type WorkshopTypeSchema} from '@/routes/events+/$id+/$workshopType+/route'
import {cn} from '@/utils/misc/misc'
import {CheckmarkCircle01Icon} from '@hugeicons/react'
import {Link} from 'react-router'
import {type z} from 'zod'
import {Button} from './ui/button'
import {Card, CardContent, CardHeader} from './ui/card'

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
	workshopType,
}: {
	eventId: string
	sessionId: string
	workshopId: string
	guest: GuestType
	sessionEnded: boolean
	attending: boolean
	disabled: boolean
	toggleGuestAttendance: (guestId: string) => void
	workshopType: z.infer<typeof WorkshopTypeSchema>
}) {
	return (
		<Card
			key={guest.id}
			className="relative flex w-full cursor-pointer flex-col gap-x-3 transition-all hover:border-primary hover:ring-1 hover:ring-ring sm:flex-row sm:items-center sm:justify-between"
		>
			<Link
				to={`/events/${eventId}/${workshopType}/${workshopId}/sessions/${sessionId}/guests/${guest.id}`}
				key={guest.id}
				preventScrollReset
				className="absolute h-full w-full"
			>
				<span className="sr-only">View</span>
			</Link>
			<CardHeader className="flex-row items-center gap-x-2 space-y-0 !p-3">
				<ContactAvatar contact={guest.contact} className="max-sm:size-10" />
				<p className="text-lg">{`${guest.contact.firstName} ${guest.contact.lastName}`}</p>
			</CardHeader>
			<CardContent className="flex flex-col items-end gap-x-1 !p-3 sm:flex-row sm:items-center">
				<Button
					variant={attending ? 'success' : 'default'}
					type="button"
					disabled={disabled}
					onClick={() => toggleGuestAttendance(guest.id)}
					className={cn(
						'group relative z-10 flex items-center gap-x-2 !text-xs',
						{'hover:!text-white': attending},
					)}
				>
					{attending ? (
						<>
							{sessionEnded ? 'Attended' : 'Attending'}
							<XMarkIcon className="size-4" />
						</>
					) : (
						<>
							Mark as {sessionEnded ? 'Attended' : 'Attending'}
							<CheckmarkCircle01Icon className="size-4" />
						</>
					)}
				</Button>
			</CardContent>
		</Card>
	)
}
