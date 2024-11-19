import {Rsvp} from '@prisma/client'
import {Link} from '@remix-run/react'
import {Card} from '~/components/ui/card'
import {type GuestType} from '~/routes/events+/$id+/guestlist'
import {ContactAvatar} from './contact_avatar'
import {Badge} from './ui/badge'

export function GuestCard({guest}: {guest: GuestType}) {
	return (
		<Card
			key={`guest-${guest.id}`}
			className="flex flex-col gap-y-2 p-3 cursor-pointer hover:opacity-85 transition-opacity relative"
		>
			<Link to={`.?guestId=${guest.id}`} className="absolute inset-0">
				<span className="sr-only">view guest details</span>
			</Link>
			<div className="flex items-center gap-x-2">
				<ContactAvatar contact={guest.contact} />
				<p className="text-lg">{`${guest.contact.firstName} ${guest.contact.lastName}`}</p>
			</div>
			<div className="flex items-center gap-x-2 overflow-x-scroll scrollbar-none">
				{guest.rsvp === Rsvp.YES ? (
					<Badge variant="success">Going</Badge>
				) : guest.rsvp === Rsvp.MAYBE ? (
					<Badge variant="warning">Maybe</Badge>
				) : guest.rsvp === Rsvp.NO ? (
					<Badge variant="destructive">Not Going</Badge>
				) : (
					<Badge>Invited</Badge>
				)}
				{guest.checkedIn ? (
					<Badge>Checked-In</Badge>
				) : guest.checkedOut ? (
					<Badge>Checked-Out</Badge>
				) : null}
			</div>
		</Card>
	)
}
