import {type LoaderReturnType} from '~/routes/events+/$id_+/campaign_.summary'
import {Communication} from './communication'

export function EmailCampaignPreview({
	guest,
}: {
	guest: LoaderReturnType['event']['guests'][number]
}) {
	console.log(guest.communications)
	return guest.communications.map(communication => (
		<Communication communication={communication} key={communication.id} />
	))
}
