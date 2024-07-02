import {type SerializeFrom} from '@remix-run/node'
import {useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useEffect, useState} from 'react'
import {type loader} from '~/routes/contacts+/$id.image'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {type Member} from '~/routes/groups+/$id'

export function ContactAvatar({
	contact,
}: {
	contact: SerializeFrom<EditableContact> | SerializeFrom<Member>['contact']
}) {
	const [imageUrl, setImageUrl] = useState<string | null | undefined>(undefined)
	const fetcher = useFetcher<typeof loader>()
	const fullName = capitalCase(`${contact.firstName} ${contact.lastName}`)

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data) {
			fetcher.load(`/contacts/${contact.id}/image`)
		}

		if (fetcher.data && imageUrl === undefined) {
			setImageUrl(fetcher.data.url)
		}

		setImageUrl(fetcher.data?.url)
	}, [contact.id, fetcher, imageUrl])

	return imageUrl ? (
		<img src={imageUrl} alt={fullName} className="size-5 rounded-full" />
	) : (
		<div className="size-6 rounded-full bg-secondary-100 flex items-center justify-center text-xs">
			{contact.firstName?.[0]?.toUpperCase()}
			{contact.lastName?.[0]?.toUpperCase()}
		</div>
	)
}
