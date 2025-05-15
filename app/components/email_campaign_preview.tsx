import {type LoaderReturnType} from '@/routes/events+/$id+/communication+/summary.$guestId'
import {AlertCircleIcon, MailRemove02Icon} from '@hugeicons/react'
import {Communication} from './communication'
import {EmptyState} from './empty-state'
import {Alert, AlertDescription, AlertTitle} from './ui/alert'
import {ScrollArea} from './ui/scroll-area'

export function EmailCampaignPreview({
	guest,
	customFields,
}: {
	guest: Awaited<LoaderReturnType['guest']>
	customFields: Awaited<LoaderReturnType['customFields']>
}) {
	const communications = guest.communications
	const contact = guest.contact
	if (!contact.email) {
		return (
			<Alert variant="warning">
				<AlertCircleIcon className="size-4" />
				<AlertTitle>Guest has no email address</AlertTitle>
				<AlertDescription>
					The guest will not receive the campaign.
				</AlertDescription>
			</Alert>
		)
	}

	if (communications.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center">
				<EmptyState
					title="No invitations setup"
					description="No invitations will be sent to this guest"
					icons={[MailRemove02Icon]}
				/>
			</div>
		)
	}

	return (
		<ScrollArea className="h-full">
			{communications.map(communication => (
				<Communication
					communication={communication}
					contact={contact}
					customFields={customFields}
					key={communication.id}
				/>
			))}
		</ScrollArea>
	)
}
