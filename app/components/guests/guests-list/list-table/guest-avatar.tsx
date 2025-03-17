import {useState} from 'react'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from '~/components/ui/hybrid-tooltip'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {cn} from '~/utils/misc/misc'
import {ContactAvatar} from '../../../contacts/contact_avatar'

type GuestAvatarType = {
	contact: Pick<EditableContact, 'firstName' | 'lastName' | 'image'>
	index: number
}

export function GuestAvatar({contact, index}: GuestAvatarType) {
	const [showTooltip, setShowTooltip] = useState(false)
	const fullName = `${contact.firstName} ${contact.lastName}`.trim()

	return (
		<HybridTooltip open={showTooltip}>
			<HybridTooltipTrigger
				onMouseEnter={() => setShowTooltip(true)}
				onMouseLeave={() => setShowTooltip(false)}
				className="rounded-full"
				tabIndex={-1}
			>
				<ContactAvatar
					contact={contact}
					className={cn(
						'size-8 border-2 border-white',
						index === 0 ? '' : '-ml-2',
					)}
				/>
			</HybridTooltipTrigger>
			<HybridTooltipContent>{fullName}</HybridTooltipContent>
		</HybridTooltip>
	)
}
