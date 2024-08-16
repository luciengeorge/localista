import {capitalCase} from 'change-case'
import {useState} from 'react'
import {type Member} from '~/routes/groups_+/$id'
import {ContactAvatar} from './contact_avatar'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

export function GroupMember({member}: {member: Member}) {
	const [open, setOpen] = useState(false)

	return (
		<TooltipProvider>
			<Tooltip open={open}>
				<TooltipTrigger
					onMouseEnter={() => setOpen(true)}
					onMouseLeave={() => setOpen(false)}
				>
					<dd>
						<ContactAvatar
							contact={member.contact}
							className="ring-2 ring-white size-7 !text-secondary-950 text-xs"
						/>
					</dd>
				</TooltipTrigger>
				<TooltipContent>
					{capitalCase(
						`${member.contact.firstName} ${member.contact.lastName}`,
					)}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	)
}
