import {Rsvp} from '@prisma/client'
import {Link, useParams} from '@remix-run/react'
import pluralize from 'pluralize'
import {type LoaderReturnType} from '~/routes/events+/$id+/campaign+/summary'
import {cn} from '~/utils/misc'
import {Badge} from './ui/badge'

export function CampaignGuest({
	guest,
}: {
	guest: LoaderReturnType['event']['guests'][number]
}) {
	const contact = guest.contact
	const {guestId} = useParams()
	const isSelected = guestId === guest.id
	const invitationsSent = guest.communications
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
				to={`./${guest.id}`}
			>
				<div className="flex w-full flex-col gap-1">
					<div className="flex items-center">
						<div className="flex items-center gap-2">
							<div className="font-semibold">
								{contact.firstName} {contact.lastName}
							</div>
						</div>
						<div
							className={cn(
								'ml-auto text-xs',
								isSelected ? 'text-foreground' : 'text-muted-foreground',
							)}
						>
							{/* <Badge className="uppercase" variant={badgeVariant} size="sm">
								{guest.rsvp === Rsvp.YES
									? 'going'
									: guest.rsvp === Rsvp.MAYBE
										? 'maybe'
										: guest.rsvp === Rsvp.NO
											? 'not going'
											: invitationsSent.length > 0
												? 'invited'
												: 'not invited'}
							</Badge> */}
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
										: 'not invited'}
					</Badge>
				</div>
			</Link>
		</>
	)
}
