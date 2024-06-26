import {MinusIcon} from '@heroicons/react/24/outline'
import {type CustomField as CustomFieldType} from '@prisma/client'
import {type SerializeFrom} from '@remix-run/node'
import {Link, useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import clsx from 'clsx'
import {useEffect, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {match} from 'ts-pattern'
import {type loader} from '~/routes/contacts+/$id.image'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {CustomField} from './custom_field'
import {ArrowExpandIcon} from './icons/arrow_expand_icon'
import {EditIcon} from './icons/edit_icon'
import {TrashIcon} from './icons/trash_icon'

export function ContactRow({
	contact,
	index,
	total,
	customFields,
	page,
	setContactId,
	visibleColumns,
	selectedContacts,
	setSelectedContacts,
}: {
	contact: SerializeFrom<EditableContact>
	index: number
	total: number
	customFields: Array<
		Pick<CustomFieldType, 'id' | 'name' | 'label' | 'datatype'>
	>
	page: number
	setContactId: React.Dispatch<React.SetStateAction<string | null>>
	visibleColumns: Array<string>
	selectedContacts: EditableContact[]
	setSelectedContacts: React.Dispatch<React.SetStateAction<EditableContact[]>>
}) {
	const [open, setOpen] = useState(false)
	const birthdate = contact.birthdate ? (
		new Date(contact.birthdate).toLocaleDateString('en-US', {
			month: 'long',
			day: 'numeric',
			year: 'numeric',
		})
	) : (
		<MinusIcon className="size-4 text-gray-500" />
	)
	const phoneNumber = contact.phone ? (
		parsePhoneNumber(contact.phone)?.formatInternational()
	) : (
		<MinusIcon className="size-4 text-gray-500" />
	)
	const fullName = capitalCase(`${contact.firstName} ${contact.lastName}`)
	const fetcher = useFetcher<typeof loader>()
	const [imageUrl, setImageUrl] = useState<string | null | undefined>(undefined)

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data) {
			fetcher.load(`/contacts/${contact.id}/image`)
		}

		if (fetcher.data && imageUrl === undefined) {
			setImageUrl(fetcher.data.url)
		}

		setImageUrl(fetcher.data?.url)
	}, [contact.id, fetcher, imageUrl])

	return (
		<tr key={contact.id}>
			<td className="relative px-7 sm:w-12 sm:px-6">
				{selectedContacts.includes(contact) && (
					<div className="absolute inset-y-0 left-0 w-0.5 bg-primary-600" />
				)}
				<label htmlFor="select" className="sr-only">
					select {capitalCase(`${contact.firstName} ${contact.lastName}`)}
				</label>
				<input
					id="select"
					type="checkbox"
					className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
					value={contact.id}
					checked={selectedContacts.includes(contact)}
					onChange={e =>
						setSelectedContacts(
							e.target.checked
								? [...selectedContacts, contact]
								: selectedContacts.filter(p => p !== contact),
						)
					}
				/>
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6 lg:pl-8',
				)}
				data-label="Name"
			>
				{imageUrl ? (
					<img src={imageUrl} alt={fullName} className="size-5 rounded-full" />
				) : (
					<div className="size-6 rounded-full bg-secondary-100 flex items-center justify-center text-xs">
						{contact.firstName?.[0]?.toUpperCase()}
						{contact.lastName?.[0]?.toUpperCase()}
					</div>
				)}
			</td>
			{visibleColumns.map(column => (
				<td
					key={column}
					className={clsx(
						index !== total - 1 ? 'border-b border-gray-200' : '',
						'px-3 py-4 text-sm text-gray-500',
						{'whitespace-nowrap': column !== 'description'},
					)}
					data-label={capitalCase(column)}
				>
					{match(column)
						.with('birthdate', () => birthdate)
						.with('phone', () => phoneNumber)
						.otherwise(
							() =>
								// @ts-ignore
								contact[column] ?? (
									<MinusIcon className="size-4 text-gray-500" />
								),
						)}
				</td>
			))}
			{customFields.map(customField => (
				<td
					key={customField.id}
					className={clsx(
						index !== total - 1 ? 'border-b border-gray-200' : '',
						'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
					)}
					data-label={customField.label}
				>
					<CustomField
						customField={customField}
						contactCustomFields={contact.contactCustomFields}
					/>
				</td>
			))}
			<td
				className={clsx(
					'py-4 px-3 text-right text-sm font-medium sm:pr-8 lg:pr-8',
					index !== total - 1 ? 'border-b border-gray-200' : '',
				)}
				data-label="Actions"
			>
				<div className="flex items-center justify-end gap-3">
					<button type="button" onClick={() => setContactId(contact.id)}>
						<span className="sr-only">View</span>
						<ArrowExpandIcon className="size-5" />
					</button>
					<Link
						to={`/contacts/${contact.id}/edit?page=${page}`}
						prefetch="intent"
					>
						<EditIcon className="size-5" />
						<span className="sr-only">Edit {fullName}</span>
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
				</div>
			</td>
		</tr>
	)
}
