import {type Contact} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import clsx from 'clsx'
import {useEffect, useState} from 'react'
import {type loader} from '~/routes/contacts+/$id.image'

export function ContactAvatar({
	contact,
	className,
}: {
	contact: Pick<Contact, 'id' | 'firstName' | 'lastName'>
	className?: string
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
		<img
			src={imageUrl}
			alt={fullName}
			className={clsx('size-6 rounded-full', className)}
		/>
	) : (
		<div
			className={clsx(
				'size-6 rounded-full bg-secondary-100 flex items-center justify-center text-xs',
				className,
			)}
		>
			{contact.firstName?.[0]?.toUpperCase()}
			{contact.lastName?.[0]?.toUpperCase()}
		</div>
	)
}
