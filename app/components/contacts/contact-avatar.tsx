import {type EditableContact} from '@/utils/contacts/schemas'
import {cn} from '@/utils/misc/misc'
import {capitalCase} from 'change-case'
import {Avatar, AvatarFallback, AvatarImage} from '../ui/avatar'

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
				src={contact.image?.variants[0]?.url}
				alt={fullName}
				loading="lazy"
				className="object-cover"
			/>
			<AvatarFallback
				className={cn(
					'size-full shrink-0 rounded-none bg-accent font-heading',
					fallbackClassName,
				)}
			>
				{contact.firstName?.[0]?.toUpperCase()}
				{contact.lastName?.[0]?.toUpperCase()}
			</AvatarFallback>
		</Avatar>
	)
}
