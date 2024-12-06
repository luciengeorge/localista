import {useFetcher, useParams} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useEffect} from 'react'
import {type loader as guestViewLoader} from '~/routes/api+/guestViews+/$id'
import {useIsPending} from '~/utils/misc'
import {CustomContactPanelData} from './custom_contact_panel_data'
import {Form} from './forms'
import {Button} from './ui/button'
import {Skeleton} from './ui/skeleton'
interface GuestViewProps {
	guestViewId: string
	contactId: string | undefined
}

export function GuestView({guestViewId, contactId}: GuestViewProps) {
	const fetcher = useFetcher<typeof guestViewLoader>()
	const params = useParams()
	const [guestId] = useQueryState('guestId')

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data && contactId) {
			console.log('here')
			fetcher.load(`/api/guestViews/${guestViewId}?contactId=${contactId}`)
		}
	}, [contactId, fetcher, guestViewId])

	const loading = fetcher.state !== 'idle' || !fetcher.data
	const formAction = `/api/guestViews/${guestViewId}`
	const isPending = useIsPending({formAction})

	return loading || !contactId ? (
		Array.from({length: 5}).map((_v, i) => (
			<Skeleton className="rounded-md w-full h-9 mb-3" key={i} />
		))
	) : (
		<>
			<Form
				method="POST"
				action={formAction}
				className="flex items-center justify-end"
			>
				{guestId ? (
					<input type="hidden" value={guestId} name="guestId" />
				) : null}
				<input type="hidden" value={params.id} name="eventId" />
				<Button variant="link-destructive" disabled={isPending}>
					delete view
				</Button>
			</Form>
			<div className="flex flex-col">
				{Object.entries(fetcher.data?.contact || {})
					.map(([key, value]): [string, string] => [key, value as string])
					.map(([key, value]: [string, string]) => (
						<div className="sm:flex sm:px-6 sm:py-5 items-center" key={key}>
							<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
								{capitalCase(key)}
							</dt>
							<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
								<div className="flex items-center sm:justify-end gap-2">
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
		</>
	)
}
