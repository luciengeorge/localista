import {type Member} from '@/routes/groups+/$id'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {ContactAvatar} from './contacts/contact-avatar'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from './ui/hybrid-tooltip'

export function GroupMember({member}: {member: Member}) {
	const [open, setOpen] = useState(false)

	return (
		<HybridTooltip open={open}>
			<HybridTooltipTrigger
				onMouseEnter={() => setOpen(true)}
				onMouseLeave={() => setOpen(false)}
			>
				<dd>
					<ContactAvatar
						contact={member.contact}
						className="size-7 text-xs !text-secondary-950 ring-2 ring-white"
					/>
				</dd>
			</HybridTooltipTrigger>
			<HybridTooltipContent>
				{capitalCase(`${member.contact.firstName} ${member.contact.lastName}`)}
			</HybridTooltipContent>
		</HybridTooltip>
	)
}
