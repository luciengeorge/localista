import {useState} from 'react'
import {type EditableContact} from '~/routes/_contacts+/__contact_form'
import {cn} from '~/utils/misc'
import {ContactAvatar} from './contact_avatar'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

type GuestAvatarType = {
	contact: Pick<EditableContact, 'firstName' | 'lastName' | 'image'>
	index: number
}

export function GuestAvatar({contact, index}: GuestAvatarType) {
	const [showTooltip, setShowTooltip] = useState(false)
	const fullName = `${contact.firstName} ${contact.lastName}`.trim()

	return (
		<TooltipProvider>
			<Tooltip open={showTooltip}>
				<TooltipTrigger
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
				</TooltipTrigger>
				<TooltipContent>{fullName}</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	)
}
