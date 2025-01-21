import {Rsvp} from '@prisma/client'
import {Link} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {Card} from '~/components/ui/card'
import {serialize, type LoaderReturnType} from '~/routes/events+/$id+/guests'
import {ContactAvatar} from './contact_avatar'
import {Badge} from './ui/badge'

export function GuestCard({
	guest,
}: {
	guest: Awaited<LoaderReturnType['guests']>[number]
}) {
	const checkedIn = Boolean(
		guest.eventCheckIns.find(
			checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
		),
	)
	const [tab] = useQueryState('tab')
	const [query] = useQueryState('q')
	const checkedOut = Boolean(
		guest.eventCheckIns.length > 0 &&
			guest.eventCheckIns.every(
				checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
			),
	)
	return (
		<Card
			key={`guest-${guest.id}`}
			className="flex flex-col gap-y-2 p-3 cursor-pointer hover:ring-1 hover:border-primary hover:ring-ring transition-all relative"
		>
			<Link
				to={`/events/${guest.eventId}/guests/${guest.id}${serialize({tab, q: query})}`}
				prefetch="intent"
				className="absolute inset-0"
				preventScrollReset
			>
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
				{checkedIn ? (
					<Badge>Checked-In</Badge>
				) : checkedOut ? (
					<Badge>Checked-Out</Badge>
				) : null}
			</div>
		</Card>
	)
}
