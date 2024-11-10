import {Await, useLoaderData} from '@remix-run/react'
import {Suspense} from 'react'
import {
	type LoaderReturnType,
	type loader as campaignLoader,
} from '~/routes/events+/$id_+/campaign_.summary'
import {Communication} from './communication'

export function EmailCampaignPreview({
	contact,
}: {
	contact: Awaited<LoaderReturnType['selectedContact']>
}) {
	const {communications} = useLoaderData<typeof campaignLoader>()
	return (
		<Suspense fallback={<div>Loading...</div>}>
			<Await resolve={communications} errorElement={<div>Error</div>}>
				{comms =>
					comms.map(communication => (
						<Communication
							communication={communication}
							contact={contact}
							key={communication.id}
						/>
					))
				}
			</Await>
		</Suspense>
	)
}
