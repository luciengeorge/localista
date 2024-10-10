import {type LoaderReturnType} from '~/routes/events+/$id_+/_setup+/campaign'
import {Communication} from './communication'

export function EmailCampaignPreview({
	guest,
}: {
	guest: LoaderReturnType['event']['guests'][number]
}) {
	return guest.communications.map(communication => (
		<Communication communication={communication} key={communication.id} />
	))
}
