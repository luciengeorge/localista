import {type Client, type User as UserType} from '@prisma/client'
import {Link} from '@remix-run/react'
import {cn} from '~/utils/misc'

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
		<tr key={user.id}>
			<td
				className={cn(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6 lg:pl-8',
				)}
			>
				{user.name}
			</td>
			<td
				className={cn(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap hidden px-3 py-4 text-sm text-gray-500 lg:table-cell',
				)}
			>
				{user.email}
			</td>
			<td
				className={cn(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'relative whitespace-nowrap py-4 pr-4 pl-3 text-right text-sm font-medium sm:pr-8 lg:pr-8',
				)}
			>
				{user.id === currentUser.id ? null : (
					<Link to="#">
						Revoke access<span className="sr-only">to {user.name}</span>
					</Link>
				)}
			</td>
		</tr>
	)
}
