import {type SerializeFrom} from '@remix-run/node'
import clsx from 'clsx'
import {useState} from 'react'
import {type Member} from '~/routes/groups+/$id'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {ContactAvatar} from './contact_avatar'
import {ArrowExpandIcon} from './icons/arrow_expand_icon'
import {TrashIcon} from './icons/trash_icon'

export function MemberRow({
	member,
	index,
	total,
	setContactId,
}: {
	member: SerializeFrom<Member>
	index: number
	total: number
	setContactId: React.Dispatch<React.SetStateAction<string | null>>
}) {
	const [open, setOpen] = useState(false)
	const contact = member.contact

	return (
		<tr key={member.id}>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6 lg:pl-8',
				)}
				data-label="Avatar"
			>
				<ContactAvatar contact={contact} />
			</td>

			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'px-3 py-4 text-sm text-gray-500',
				)}
				data-label="First name"
			>
				{contact.firstName}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Last name"
			>
				{contact.lastName}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Email"
			>
				{contact.email}
			</td>
			<td
				className={clsx(
					'py-4 px-3 text-right text-sm font-medium sm:pr-8 lg:pr-8',
					index !== total - 1 ? 'border-b border-gray-200' : '',
				)}
				data-label="Actions"
			>
				<div className="flex items-center justify-end gap-3">
					<button type="button" onClick={() => setContactId(contact.id)}>
						<span className="sr-only">View</span>
						<ArrowExpandIcon className="size-5" />
					</button>
					<button
						type="button"
						onClick={() => setOpen(true)}
						className="p-0 flex items-center justify-center text-destructive group focus:outline-none"
					>
						<TrashIcon className="size-5 group-hover:text-red-700" />
						<span className="sr-only">Delete</span>
					</button>
					<ConfirmDeleteDialog
						id={member.id}
						open={open}
						setOpen={setOpen}
						resource="member"
						action="remove"
					/>
				</div>
			</td>
		</tr>
	)
}
