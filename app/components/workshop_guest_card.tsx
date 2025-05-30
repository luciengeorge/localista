import XCrossIcon from "@/components/icons/xcross-icon";
import {ContactAvatar} from '@/components/contacts/contact-avatar'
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
			className="relative w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-x-3 cursor-pointer hover:ring-1 hover:border-primary hover:ring-ring transition-all"
		>
			<Link
				to={`/events/${eventId}/${workshopType}/${workshopId}/sessions/${sessionId}/guests/${guest.id}`}
				key={guest.id}
				preventScrollReset
				className="absolute w-full h-full"
			>
				<span className="sr-only">View</span>
			</Link>
			<CardHeader className="flex-row items-center gap-x-2 space-y-0 !p-3">
				<ContactAvatar contact={guest.contact} className="max-sm:size-10" />
				<p className="text-lg">{`${guest.contact.firstName} ${guest.contact.lastName}`}</p>
			</CardHeader>
			<CardContent className="flex flex-col items-end sm:flex-row sm:items-center gap-x-1 !p-3">
				<Button
					variant={attending ? 'success' : 'default'}
					type="button"
					disabled={disabled}
					onClick={() => toggleGuestAttendance(guest.id)}
					className={cn(
						'relative z-10 group flex items-center gap-x-2 !text-xs',
						{'hover:!text-white': attending},
					)}
				>
					{attending ? (
						<>
							{sessionEnded ? 'Attended' : 'Attending'}
							<XCrossIcon className="size-4" />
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
