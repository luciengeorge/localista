import {Delete02Icon} from '@hugeicons/react'
import {useParams} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useEffect, useState} from 'react'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type loader as guestViewLoader} from '~/routes/api+/guestViews+/$id'
import {CustomContactPanelData} from './custom_contact_panel_data'
import {Form} from './forms'
import {Button} from './ui/button'
import {Skeleton} from './ui/skeleton'
interface GuestViewProps {
	guestViewId: string
	contactId: string | undefined
}
type GuestViewData = Awaited<ReturnType<typeof guestViewLoader>>['data']
type Contact = GuestViewData['contact']
type CustomField = GuestViewData['customFields'][number]

export function GuestView({guestViewId, contactId}: GuestViewProps) {
	const fetcher = useAsyncFetcher<typeof guestViewLoader>()
	const params = useParams()

	const [contact, setContact] = useState<Contact | null>(null)
	const [customFields, setCustomFields] = useState<CustomField[]>([])

	async function loadGuestViewData() {
		if (fetcher.state === 'idle' && contactId) {
			const data = await fetcher.load(
				`/api/guestViews/${guestViewId}?contactId=${contactId}`,
			)
			setContact(data?.contact ?? null)
			setCustomFields(data?.customFields ?? [])
		}
	}

	useEffect(() => {
		loadGuestViewData()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	return !contactId ? (
		Array.from({length: 5}).map((_v, i) => (
			<Skeleton className="rounded-md w-full h-9 mb-3" key={i} />
		))
	) : (
		<>
			<Form
				method="POST"
				action={`/api/guestViews/${guestViewId}`}
				className="flex items-center justify-end"
			>
				<input type="hidden" value={params.guestId} name="guestId" />
				<input type="hidden" value={params.id} name="eventId" />
				<Button
					variant="ghost"
					className="hover:bg-secondary-100 hover:text-destructive"
					size="icon"
				>
					<Delete02Icon className="size-4" />
				</Button>
			</Form>
			<div className="flex flex-col">
				{Object.entries(contact || {})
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
				{customFields.map(customField => (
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
