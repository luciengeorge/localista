import {capitalCase} from 'change-case'
import {type EditableContact} from '~/routes/_contacts+/__contact_form'
import {cn} from '~/utils/misc'
import {Avatar, AvatarFallback, AvatarImage} from './ui/avatar'

export function ContactAvatar({
	contact,
	className,
	fallbackClassName,
}: {
	contact: Pick<EditableContact, 'firstName' | 'lastName' | 'image'>
	className?: string
	fallbackClassName?: string
}) {
	const fullName = capitalCase(`${contact.firstName} ${contact.lastName}`)

	return (
		<Avatar className={className}>
			<AvatarImage
				src={contact.image?.variants[0].url}
				alt={fullName}
				loading="lazy"
			/>
			<AvatarFallback
				className={cn(
					'bg-secondary-100 shrink-0 rounded-full size-full font-heading',
					fallbackClassName,
				)}
			>
				{contact.firstName?.[0]?.toUpperCase()}
				{contact.lastName?.[0]?.toUpperCase()}
			</AvatarFallback>
		</Avatar>
	)
}
