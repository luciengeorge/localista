import {capitalCase} from 'change-case'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {cn} from '~/utils/misc'
import {Avatar, AvatarFallback, AvatarImage} from './ui/avatar'

export function ContactAvatar({
	contact,
	className,
}: {
	contact: Pick<EditableContact, 'firstName' | 'lastName' | 'image'>
	className?: string
}) {
	const fullName = capitalCase(`${contact.firstName} ${contact.lastName}`)

	return (
		<Avatar>
			<AvatarImage
				src={contact.image?.variants[0].url}
				alt={fullName}
				className={className}
			/>
			<AvatarFallback className={cn('bg-secondary-100', className)}>
				{contact.firstName?.[0]?.toUpperCase()}
				{contact.lastName?.[0]?.toUpperCase()}
			</AvatarFallback>
		</Avatar>
	)
}
