import {capitalCase} from 'change-case'
import clsx from 'clsx'
import {type EditableContact} from '~/routes/contacts+/__contact_form'

export function ContactAvatar({
	contact,
	className,
}: {
	contact: Pick<EditableContact, 'firstName' | 'lastName' | 'image'>
	className?: string
}) {
	const fullName = capitalCase(`${contact.firstName} ${contact.lastName}`)

	return contact.image?.variants[0].url ? (
		<img
			src={contact.image?.variants[0].url}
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
