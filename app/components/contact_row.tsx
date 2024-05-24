import {MinusIcon} from '@heroicons/react/24/outline'
import {type Account, type CustomField} from '@prisma/client'
import {type SerializeFrom} from '@remix-run/node'
import {Link} from '@remix-run/react'
import clsx from 'clsx'

export function ContactRow({
	contact,
	index,
	total,
}: {
	contact: SerializeFrom<
		Omit<Account, 'createdAt' | 'updatedAt' | 'clientId'> & {
			customFields: Array<CustomField>
		}
	>
	index: number
	total: number
}) {
	return (
		<tr key={contact.id}>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6 lg:pl-8',
				)}
				data-label="Name"
			>
				{contact.name}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Type"
			>
				{contact.type ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			{contact.customFields.map(customField => (
				<td
					key={customField.id}
					className={clsx(
						index !== total - 1 ? 'border-b border-gray-200' : '',
						'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
					)}
					data-label={customField.key.slice(0, -3)}
				>
					{customField.value ?? <MinusIcon className="size-4 text-gray-500" />}
				</td>
			))}
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'relative whitespace-nowrap py-4 pr-4 pl-3 text-right text-sm font-medium sm:pr-8 lg:pr-8',
				)}
				data-label="Actions"
			>
				<Link to="#">
					Edit<span className="sr-only">, {contact.name}</span>
				</Link>
			</td>
		</tr>
	)
}
