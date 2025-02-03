import {useLoaderData} from '@remix-run/react'
import {
	type LoaderReturnType,
	type loader as campaignSummaryGuestLoader,
} from '~/routes/events+/$id+/campaign+/summary.$guestId'
import {Communication} from './communication'

export function EmailCampaignPreview({
	contact,
}: {
	contact: Awaited<LoaderReturnType['guest']['contact']>
}) {
	const {guest} = useLoaderData<typeof campaignSummaryGuestLoader>()
	const communications = guest.communications
	return communications.map(communication => (
		<Communication
			communication={communication}
			contact={contact}
			key={communication.id}
		/>
	))
}
