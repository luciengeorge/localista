import {MinusIcon} from '@heroicons/react/24/outline'
import {type CustomField} from '@prisma/client'
import {type SerializeFrom} from '@remix-run/node'
import {Link} from '@remix-run/react'
import clsx from 'clsx'
import {useState} from 'react'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {ArrowExpandIcon} from './icons/arrow_expand_icon'
import {EditIcon} from './icons/edit_icon'
import {TrashIcon} from './icons/trash_icon'

export function ContactRow({
	contact,
	index,
	total,
	instanceUrl,
	customFields,
	page,
	setContactId,
}: {
	contact: SerializeFrom<EditableContact>
	index: number
	total: number
	instanceUrl?: string
	customFields: Array<Pick<CustomField, 'id' | 'name' | 'label'>>
	page: number
	setContactId: React.Dispatch<React.SetStateAction<string | null>>
}) {
	const [open, setOpen] = useState(false)
	const birthdate = contact.birthdate
		? new Date(contact.birthdate).toLocaleDateString('en-US', {
				month: 'long',
				day: 'numeric',
				year: 'numeric',
			})
		: null

	return (
		<tr key={contact.id}>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6 lg:pl-8',
				)}
				data-label="Name"
			>
				{contact.photoUrl && instanceUrl && contact.salesforceId ? (
					<img
						src={`${instanceUrl}${contact.photoUrl}`}
						alt={contact.name}
						className="size-5 rounded-full"
					/>
				) : (
					<div className="size-6 rounded-full bg-secondary-100 flex items-center justify-center text-xs">
						{contact.firstName?.[0]?.toUpperCase()}
						{contact.lastName?.[0]?.toUpperCase()}
					</div>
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
				{birthdate ?? <MinusIcon className="size-4 text-gray-500" />}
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
					'relative whitespace-nowrap py-4 pr-4 pl-3 text-right text-sm font-medium sm:pr-8 lg:pr-8 flex items-center justify-end gap-3',
				)}
				data-label="Actions"
			>
				<button type="button" onClick={() => setContactId(contact.id)}>
					<span className="sr-only">View</span>
					<ArrowExpandIcon className="size-5" />
				</button>
				<Link
					to={`/contacts/${contact.id}/edit?page=${page}`}
					prefetch="intent"
				>
					<EditIcon className="size-5" />
					<span className="sr-only">Edit {contact.name}</span>
				</Link>
				<button
					type="button"
					onClick={() => setOpen(true)}
					className="p-0 flex items-center justify-center text-destructive group focus:outline-none"
				>
					<TrashIcon className="size-5 group-hover:text-red-700" />
					<span className="sr-only">Delete</span>
				</button>
				<ConfirmDeleteDialog
					id={contact.id}
					open={open}
					setOpen={setOpen}
					resource="contact"
				/>
			</td>
		</tr>
	)
}
