import {type Client, type User as UserType} from '@prisma/client'
import {Link} from '@remix-run/react'
import {TableCell, TableRow} from './ui/table'

export function User({
	user,
	index,
	total,
	currentUser,
}: {
	user: Pick<UserType, 'id' | 'email' | 'name'>
	currentUser: Pick<UserType, 'id' | 'email'> & {
		client: Pick<Client, 'id'>
	}
	index: number
	total: number
}) {
	return (
		<TableRow>
			<TableCell className="td" data-label="Name" scope="row">
				{user.name}
			</TableCell>
			<TableCell className="td" data-label="Email">
				{user.email}
			</TableCell>
			<TableCell className="td !text-center" data-label="Actions">
				{user.id === currentUser.id ? null : (
					<Link to="#">
						Revoke access<span className="sr-only">to {user.name}</span>
					</Link>
				)}
			</TableCell>
		</TableRow>
	)
}
