import {Rsvp} from '@prisma/client'
import {useSearchParams} from '@remix-run/react'
import {Card} from '~/components/ui/card'
import {type GuestType} from '~/routes/events+/$id_+/guestlist'
import {ContactAvatar} from './contact_avatar'
import {Badge} from './ui/badge'

export function GuestCard({
	guest,
	showIcons = false,
	showBadges = true,
}: {
	guest: GuestType
	showIcons?: boolean
	showBadges?: boolean
}) {
	const [, setSearchParams] = useSearchParams()

	return (
		<Card
			key={`guest-${guest.id}`}
			onClick={() => {
				setSearchParams(prev => {
					prev.set('guestId', guest.id)
					return prev
				})
			}}
			className="flex flex-col gap-y-2 p-3 cursor-pointer hover:opacity-85 transition-opacity"
		>
			<div className="flex items-center gap-x-2">
				<ContactAvatar contact={guest.contact} />
				<p className="text-lg">{`${guest.contact.firstName} ${guest.contact.lastName}`}</p>
			</div>
			<div className="flex items-center gap-x-2 overflow-x-scroll scrollbar-none">
				{showBadges ? (
					<>
						{guest.rsvp === Rsvp.YES ? (
							<Badge className="bg-green-200">Going</Badge>
						) : guest.rsvp === Rsvp.MAYBE ? (
							<Badge className="bg-orange-200">Maybe</Badge>
						) : guest.rsvp === Rsvp.NO ? (
							<Badge className="bg-red-200">Not Going</Badge>
						) : (
							<Badge>Invited</Badge>
						)}
						{guest.checkedIn ? (
							<Badge>Checked-In</Badge>
						) : guest.checkedOut ? (
							<Badge>Checked-Out</Badge>
						) : null}
					</>
				) : null}
			</div>
		</Card>
	)
}
