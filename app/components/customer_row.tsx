import {MinusIcon} from '@heroicons/react/24/outline'
import {type CustomField, type Customer as CustomerType} from '@prisma/client'
import {type SerializeFrom} from '@remix-run/node'
import {Link} from '@remix-run/react'
import clsx from 'clsx'

export function CustomerRow({
	customer,
	index,
	total,
}: {
	customer: SerializeFrom<
		Omit<CustomerType, 'createdAt' | 'updatedAt' | 'clientId'> & {
			customFields: Array<CustomField>
		}
	>
	index: number
	total: number
}) {
	return (
		<tr key={customer.id}>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6 lg:pl-8',
				)}
				data-label="Name"
			>
				{customer.name}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Type"
			>
				{customer.type ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			{customer.customFields.map(customField => (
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
					Edit<span className="sr-only">, {customer.name}</span>
				</Link>
			</td>
		</tr>
	)
}
