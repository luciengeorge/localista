import {type Group, type User} from '@prisma/client'
import {Link} from '@remix-run/react'
import {useCallback, useState} from 'react'
import {type Member} from '~/routes/groups+/$id'
import {formatDateTime} from '~/utils/misc'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {GroupMember} from './group_member'
import {EditIcon} from './icons/edit_icon'
import {TrashIcon} from './icons/trash_icon'

export function GroupRow({
	group,
}: {
	group: Pick<Group, 'id' | 'name'> & {
		updatedAt: string
		_count: {members: number}
		members: Array<Member>
		user: Pick<User, 'id' | 'name'>
	}
}) {
	const [open, setOpen] = useState(false)

	const handleOnClick = useCallback(
		(event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
			event.stopPropagation()
			setOpen(true)
		},
		[],
	)
	return (
		<li
			key={group.id}
			className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-2 sm:flex-nowrap bg-white/50 rounded-lg px-3 mb-3 hover:bg-white"
		>
			<Link to={`/groups/${group.id}`} className="grow">
				<div>
					<p className="text-sm font-semibold leading-6 text-gray-900">
						{group.name}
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
			</Link>
			<dl className="flex w-full flex-none justify-between items-center gap-x-4 sm:w-auto">
				<div className="flex -space-x-0.5">
					<dt className="sr-only">Commenters</dt>
					{group.members.map(member => (
						<GroupMember key={member.id} member={member} />
					))}
				</div>
				<Link to={`/groups/${group.id}/edit`} className="!cursor-pointer">
					<EditIcon className="size-5" />
				</Link>
				<button
					type="button"
					onClick={handleOnClick}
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
