import {Rsvp} from '@prisma/client'
import {Link, useParams} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import pluralize from 'pluralize'
import {type LoaderReturnType} from '~/routes/events+/$id+/communication+/summary'
import {cn} from '~/utils/misc/misc'
import {Badge} from './ui/badge'

export function CampaignGuest({
	guest,
	eventId,
}: {
	guest: LoaderReturnType['event']['guests'][number]
	eventId: string
}) {
	const contact = guest.contact
	const {guestId} = useParams()
	const isSelected = guestId === guest.id
	const invitationsSent = guest.communications
	const [query] = useQueryState('q')
	const badgeVariant =
		guest.rsvp === Rsvp.YES
			? 'success'
			: guest.rsvp === Rsvp.MAYBE
				? 'warning'
				: guest.rsvp === Rsvp.PENDING
					? 'default'
					: 'destructive'

	return (
		<>
			<Link
				key={guest.id}
				className={cn(
					'flex flex-col items-start gap-2 !text-foreground rounded-lg border p-3 text-left text-sm transition-all hover:bg-accent',
					isSelected ? 'bg-accent border-primary' : 'bg-white',
				)}
				to={`/events/${eventId}/communication/summary/${guest.id}?${query ? new URLSearchParams({q: query}).toString() : ''}`}
			>
				<div className="flex w-full flex-col gap-1">
					<div className="flex items-center">
						<div className="flex items-center gap-2">
							<div className="font-semibold">
								{contact.firstName} {contact.lastName}
							</div>
						</div>
					</div>
					<div className="text-xs font-medium">
						{invitationsSent.length === 0
							? 'No invitations sent'
							: `${pluralize('invitation', invitationsSent.length, true)} sent`}
					</div>
				</div>

				<div className="flex items-center gap-2">
					<Badge className="uppercase" variant={badgeVariant} size="sm">
						{guest.rsvp === Rsvp.YES
							? 'going'
							: guest.rsvp === Rsvp.MAYBE
								? 'maybe'
								: guest.rsvp === Rsvp.NO
									? 'not going'
									: invitationsSent.length > 0
										? 'invited'
										: null}
					</Badge>
				</div>
			</Link>
		</>
	)
}
