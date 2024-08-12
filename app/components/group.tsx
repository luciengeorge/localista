import {type Group, type User} from '@prisma/client'
import {Link} from '@remix-run/react'
import {useCallback, useState} from 'react'
import {type Member} from '~/routes/groups+/$id'
import {cn, formatDateTime} from '~/utils/misc'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {GroupMember} from './group_member'

export function Group({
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
		<Link
			to={`/groups/${group.id}`}
			className="flex flex-col items-start justify-between gap-x-6 gap-y-4 py-2 sm:flex-nowrap bg-white/50 border rounded-lg px-3 mb-3 hover:bg-white"
		>
			<div className="w-full">
				<div className="flex items-center justify-between w-full">
					<p className="text-sm font-semibold leading-6 text-gray-900">
						{group.name}
					</p>
					<div className="flex items-center justify-end gap-3">
						<Link
							to={`/groups/${group.id}/edit`}
							className="!cursor-pointer text-xs"
						>
							edit
						</Link>
						<button
							type="button"
							onClick={handleOnClick}
							className="p-0 flex items-center justify-center text-destructive group focus:outline-none text-xs"
						>
							delete
						</button>
						<ConfirmDeleteDialog
							id={group.id}
							open={open}
							setOpen={setOpen}
							resource="group"
						/>
					</div>
				</div>
				<dl
					className={cn(
						'mt-1 flex w-full flex-none items-center gap-x-4',
						group.members.length > 0 ? 'justify-between' : 'justify-end',
					)}
				>
					{group.members.length > 0 ? (
						<div className="flex flex-wrap -space-x-0.5">
							<dt className="sr-only">Members</dt>
							{group.members.slice(0, 10).map(member => (
								<GroupMember key={member.id} member={member} />
							))}
						</div>
					) : null}
				</dl>
			</div>
			<div className="flex items-center justify-between w-full">
				<div className="flex items-center justify-between gap-x-2 w-full">
					<p className="text-xs text-secondary-900">{group.user.name}</p>
					<p className="text-xs text-secondary-900">
						<time dateTime={group.updatedAt.toString()}>
							{formatDateTime(group.updatedAt)}
						</time>
					</p>
				</div>
			</div>
		</Link>
	)
}
