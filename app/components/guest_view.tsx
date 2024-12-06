import {useFetcher} from '@remix-run/react'
import {useEffect} from 'react'
import {type loader as guestViewLoader} from '~/routes/api+/guestViews+/$id'
import {CustomContactPanelData} from './custom_contact_panel_data'
import {Skeleton} from './ui/skeleton'
interface GuestViewProps {
	guestViewId: string
	contactId: string | undefined
}

export function GuestView({guestViewId, contactId}: GuestViewProps) {
	const fetcher = useFetcher<typeof guestViewLoader>()

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data && contactId) {
			fetcher.load(`/api/guestViews/${guestViewId}?contactId=${contactId}`)
		}
	}, [contactId, fetcher, guestViewId])

	const loading = fetcher.state !== 'idle' || !fetcher.data
	return loading || !contactId ? (
		Array.from({length: 5}).map((_v, i) => (
			<Skeleton className="rounded-md w-full h-9 mb-3" key={i} />
		))
	) : (
		<div className="flex flex-col gap-3">
			{Object.entries(fetcher.data?.contact || {})
				.map(([key, value]): [string, string] => [key, value as string])
				.map(([key, value]) => (
					<div className="sm:flex sm:px-6 sm:py-5 items-center" key={key}>
						<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
							{key}
						</dt>
						<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
							<div className="flex items-center md:justify-end gap-2">
								{value}
							</div>
						</dd>
					</div>
				))}
			{fetcher.data?.customFields.map(customField => (
				<CustomContactPanelData
					customField={customField}
					contactId={contactId}
					key={customField.id}
				/>
			))}
		</div>
	)
}
