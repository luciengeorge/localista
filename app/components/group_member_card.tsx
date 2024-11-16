import {Delete02Icon} from '@hugeicons/react'
import {useState} from 'react'
import {type LoaderReturnType} from '~/routes/groups_+/$id'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {ContactAvatar} from './contact_avatar'
import {Badge} from './ui/badge'
import {Button} from './ui/button'
import {Card, CardFooter, CardHeader} from './ui/card'

export function GroupMemberCard({
	member,
}: {
	member: LoaderReturnType['data']['group']['members'][number]
}) {
	const {id, contact} = member
	const [open, setOpen] = useState(false)

	return (
		<Card key={id}>
			<CardHeader className="items-center gap-2">
				<ContactAvatar contact={contact} />
				{contact.firstName} {contact.lastName}
			</CardHeader>
			<CardFooter className="justify-between bg-secondary-50 rounded-b-xl p-3">
				<Badge variant="default">{contact.preferredCommunicationChannel}</Badge>
				<Button
					type="button"
					variant="link-destructive"
					onClick={() => setOpen(true)}
				>
					<span className="sr-only">remove from group</span>
					<Delete02Icon className="size-5" />
				</Button>
				<ConfirmDeleteDialog
					id={id}
					open={open}
					setOpen={setOpen}
					resource="member"
				/>
			</CardFooter>
		</Card>
	)
}
