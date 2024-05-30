import {MinusIcon} from '@heroicons/react/24/outline'
import {
	type Contact,
	type ContactCustomField,
	type CustomField,
} from '@prisma/client'
import {type SerializeFrom} from '@remix-run/node'
import {Link} from '@remix-run/react'
import clsx from 'clsx'

export function ContactRow({
	contact,
	index,
	total,
	instanceUrl,
	customFields,
}: {
	contact: SerializeFrom<
		Omit<Contact, 'createdAt' | 'updatedAt' | 'clientId' | 'accountId'> & {
			contactCustomFields: Array<
				Pick<ContactCustomField, 'id' | 'customFieldId' | 'value'>
			>
		}
	>
	index: number
	total: number
	instanceUrl?: string
	customFields: Array<Pick<CustomField, 'id' | 'name' | 'label'>>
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
				{contact.photoUrl && instanceUrl ? (
					<img
						src={`${instanceUrl}${contact.photoUrl}`}
						alt={contact.name}
						className="size-5 rounded-full"
					/>
				) : (
					<div className="size-5 rounded-full bg-secondary-300" />
				)}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Salutation"
			>
				{contact.salutation ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Name"
			>
				{contact.name ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Email"
			>
				{contact.email ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Phone"
			>
				{contact.phone ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Mobile Phone"
			>
				{contact.mobilePhone ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Birthdate"
			>
				{contact.birthdate ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
				data-label="Title"
			>
				{contact.title ?? <MinusIcon className="size-4 text-gray-500" />}
			</td>
			{customFields.map(customField => (
				<td
					key={customField.id}
					className={clsx(
						index !== total - 1 ? 'border-b border-gray-200' : '',
						'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
					)}
					data-label={customField.label}
				>
					{contact.contactCustomFields.find(
						field => field.customFieldId === customField.id,
					)?.value ?? <MinusIcon className="size-4 text-gray-500" />}
				</td>
			))}
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'relative whitespace-nowrap py-4 pr-4 pl-3 text-right text-sm font-medium sm:pr-8 lg:pr-8',
				)}
				data-label="Actions"
			>
				<Link to={`./${contact.id}/edit`}>
					Edit<span className="sr-only">, {contact.name}</span>
				</Link>
			</td>
		</tr>
	)
}
