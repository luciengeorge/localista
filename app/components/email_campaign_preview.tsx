import {MailRemove02Icon} from '@hugeicons/react'
import {useLoaderData} from '@remix-run/react'
import {
	type LoaderReturnType,
	type loader as campaignSummaryGuestLoader,
} from '~/routes/events+/$id+/communication+/summary.$guestId'
import {Communication} from './communication'
import {EmptyState} from './empty-state'

export function EmailCampaignPreview({
	contact,
}: {
	contact: Awaited<LoaderReturnType['guest']['contact']>
}) {
	const {guest, customFields} =
		useLoaderData<typeof campaignSummaryGuestLoader>()
	const communications = guest.communications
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
	return communications.map(communication => (
		<Communication
			communication={communication}
			contact={contact}
			customFields={customFields}
			key={communication.id}
		/>
	))
}
