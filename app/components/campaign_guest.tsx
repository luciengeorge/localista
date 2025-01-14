import {Rsvp} from '@prisma/client'
import {useSearchParams} from '@remix-run/react'
import pluralize from 'pluralize'
import {type LoaderReturnType} from '~/routes/events+/$id+/campaign+/summary'
import {cn} from '~/utils/misc'
import {ContactAvatar} from './contact_avatar'
import {Badge} from './ui/badge'

export function CampaignGuest({
	guest,
}: {
	guest: LoaderReturnType['event']['guests'][number]
}) {
	const contact = guest.contact
	const [searchParams, setSearchParams] = useSearchParams()
	const isSelected = searchParams.get('guestId') === guest.id
	const invitationsSent = guest.communications
	const badgeVariant =
		guest.rsvp === Rsvp.YES
			? 'success'
			: guest.rsvp === Rsvp.MAYBE
				? 'warning'
				: guest.rsvp === Rsvp.PENDING
					? 'default'
					: 'destructive'
	console.log({rsvp: guest.rsvp, badgeVariant, id: guest.id})

	return (
		<li>
			<button
				className={cn('p-2 bg-white rounded-lg w-full h-full relative', {
					'bg-primary text-white': isSelected,
				})}
				type="button"
				onClick={() => setSearchParams({guestId: guest.id})}
			>
				<Badge
					className="absolute top-1 right-1 uppercase"
					variant={badgeVariant}
					size="sm"
				>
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
				<span className="sr-only">
					Select {contact.firstName} {contact.lastName}
				</span>
				<div className="flex items-center gap-3">
					<div className="relative">
						<ContactAvatar
							contact={contact}
							className="size-10 text-secondary-700"
						/>
					</div>
					<div className="flex flex-col items-start my-4">
						<span className="text-left">
							{contact.firstName} {contact.lastName}
						</span>
						<span
							className={cn('text-gray-400 text-xs italic text-left', {
								'text-gray-200': isSelected,
							})}
						>
							{invitationsSent.length === 0
								? 'No invitations sent'
								: `${pluralize('invitation', invitationsSent.length, true)} sent`}
						</span>
					</div>
				</div>
			</button>
		</li>
	)
}
