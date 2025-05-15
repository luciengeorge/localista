import {useState} from 'react'
import {type Client, type User} from '~/prisma/client'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {Button} from './ui/button'
import {TableCell, TableRow} from './ui/table'

export function TeamMember({
	user,
	currentUser,
}: {
	user: Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'role'>
	currentUser: Pick<User, 'id' | 'email'> & {
		client: Pick<Client, 'id'>
	}
}) {
	const [open, setOpen] = useState(false)
	return (
		<TableRow>
			<TableCell className="td" data-label="Name" scope="row">
				{user.firstName} {user.lastName}
			</TableCell>
			<TableCell className="td" data-label="Email">
				{user.email}
			</TableCell>
			<TableCell className="td" data-label="Role">
				{user.role}
			</TableCell>
			<TableCell className="td !text-end" data-label="Actions">
				{user.id === currentUser.id ? null : (
					<>
						<Button variant="link" onClick={() => setOpen(true)} type="button">
							revoke access
							<span className="sr-only">
								to {user.firstName} {user.lastName}
							</span>
						</Button>
						<ConfirmDeleteDialog
							resource="user"
							id={user.id}
							path={`/api/users/${user.id}`}
							open={open}
							setOpen={setOpen}
						/>
					</>
				)}
			</TableCell>
		</TableRow>
	)
}
