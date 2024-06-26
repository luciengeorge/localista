import {
	type Contact,
	type Group,
	type GroupMember,
	type User,
} from '@prisma/client'
import {Link} from '@remix-run/react'
import {useState} from 'react'
import {formatDateTime} from '~/utils/misc'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {TrashIcon} from './icons/trash_icon'

export function GroupRow({
	group,
}: {
	group: Pick<Group, 'id' | 'name'> & {
		updatedAt: string
		_count: {members: number}
		members: Array<
			Pick<GroupMember, 'id'> & {
				contact: Pick<Contact, 'firstName' | 'lastName'>
			}
		>
		user: Pick<User, 'id' | 'name'>
	}
}) {
	const [open, setOpen] = useState(false)
	return (
		<li
			key={group.id}
			className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-2 sm:flex-nowrap bg-primary-200 rounded-lg px-3 mb-3"
		>
			<div>
				<p className="text-sm font-semibold leading-6 text-gray-900">
					<Link to={`/groups/${group.id}`} className="hover:underline">
						{group.name}
					</Link>
				</p>
				<div className="mt-1 flex items-center gap-x-2 text-xs leading-5 text-gray-500">
					<p>{group.user.name}</p>
					<svg viewBox="0 0 2 2" className="h-0.5 w-0.5 fill-current">
						<circle cx={1} cy={1} r={1} />
					</svg>
					<p>
						<time dateTime={group.updatedAt.toString()}>
							{formatDateTime(group.updatedAt)}
						</time>
					</p>
				</div>
			</div>
			<dl className="flex w-full flex-none justify-between gap-x-8 sm:w-auto">
				<div className="flex -space-x-0.5">
					<dt className="sr-only">Commenters</dt>
					{group.members.map(member => (
						<dd key={member.id}>
							<div className="size-8 rounded-full bg-secondary-100 flex items-center justify-center text-xs border-2 border-secondary-300 -ml-2">
								{member.contact.firstName?.[0]?.toUpperCase()}
								{member.contact.lastName?.[0]?.toUpperCase()}
							</div>
						</dd>
					))}
				</div>
				<button
					type="button"
					onClick={() => setOpen(true)}
					className="p-0 flex items-center justify-center text-destructive group focus:outline-none"
				>
					<TrashIcon className="size-5 group-hover:text-red-700" />
					<span className="sr-only">Delete</span>
				</button>
				<ConfirmDeleteDialog
					id={group.id}
					open={open}
					setOpen={setOpen}
					resource="group"
				/>
			</dl>
		</li>
	)
}
