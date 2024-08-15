import {MinusIcon} from '@heroicons/react/24/outline'
import {type SerializeFrom} from '@remix-run/node'
import {Link, useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useCallback, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {match} from 'ts-pattern'
import {SELECT_CONTACTS_INTENT, type action} from '~/routes/contacts'
import {type action as createCustomTagAction} from '~/routes/contacts+/$contactId+/contactTags'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {cn} from '~/utils/misc'
import {ChannelForm} from './channel_form'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {ContactAvatar} from './contact_avatar'
import {ContactTagForm} from './contact_tag_form'
import {
	CreateContactTagForm,
	TOGGLE_COLUMN_INTENT,
} from './create_contact_tag_form'
import {CustomField} from './custom_field'
import {ArrowExpandIcon} from './icons/arrow_expand_icon'
import {EditIcon} from './icons/edit_icon'
import {TrashIcon} from './icons/trash_icon'
import {Button, buttonVariants} from './ui/button'
import {TableCell, TableRow} from './ui/table'

function useOptimisticTags({contact}: {contact: EditableContact}) {
	const contactTags = contact.contactTags
	const fetcher = useFetcher<typeof createCustomTagAction>({
		key: TOGGLE_COLUMN_INTENT,
	})
	const tagName = fetcher.formData?.get('name') as string
	if (tagName) {
		return [...contactTags, {id: 'new', tag: {name: tagName}}]
	}
	return contactTags
}

export function ContactRow({
	contact,
	page,
	setContactId,
	visibleColumns,
	selectedContactIds,
	setSelectedContactIds,
}: {
	contact: SerializeFrom<EditableContact>
	page?: number
	setContactId: React.Dispatch<React.SetStateAction<string | null>>
	visibleColumns: Array<string>
	selectedContactIds: Set<string>
	setSelectedContactIds: React.Dispatch<React.SetStateAction<Set<string>>>
}) {
	const customFields = contact.client.customFields
	const contactsFetcher = useFetcher<typeof action>({
		key: SELECT_CONTACTS_INTENT,
	})
	const [open, setOpen] = useState(false)
	const birthdate = contact.birthdate ? (
		new Date(contact.birthdate).toLocaleDateString('en-US', {
			month: 'long',
			day: 'numeric',
			year: 'numeric',
		})
	) : (
		<MinusIcon className="w-4 h-auto text-gray-500" />
	)
	const phoneNumber = contact.phone ? (
		parsePhoneNumber(contact.phone)?.formatInternational()
	) : (
		<MinusIcon className="w-4 h-auto text-gray-500" />
	)
	const fullName = capitalCase(`${contact.firstName} ${contact.lastName}`)
	const contactTags = useOptimisticTags({contact})
	const onChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			setSelectedContactIds(() => {
				const newIds = new Set(selectedContactIds)
				e.target.checked ? newIds.add(contact.id) : newIds.delete(contact.id)
				return newIds
			})
			contactsFetcher.submit(
				{
					contactIds: [...selectedContactIds],
					intent: SELECT_CONTACTS_INTENT,
				},
				{
					method: 'POST',
					encType: 'application/json',
					action: '/contacts',
				},
			)
		},
		[contact.id, contactsFetcher, selectedContactIds, setSelectedContactIds],
	)

	return (
		<TableRow>
			{selectedContactIds ? (
				<TableCell className="td relative px-7 sm:w-12 sm:px-6" scope="row">
					{selectedContactIds.has(contact.id) ? (
						<div className="absolute inset-y-0 left-0 w-0.5 bg-primary-600" />
					) : null}
					<label htmlFor="select" className="sr-only">
						select {capitalCase(`${contact.firstName} ${contact.lastName}`)}
					</label>
					<input
						id="select"
						type="checkbox"
						className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
						value={contact.id}
						checked={selectedContactIds.has(contact.id)}
						onChange={onChange}
					/>
				</TableCell>
			) : null}
			<TableCell className="td" data-label="Avatar" scope="row">
				<ContactAvatar contact={contact} />
			</TableCell>
			{visibleColumns.map(column => (
				<TableCell
					key={column}
					className={cn('td group', {'!text-left': column === 'description'})}
					scope="row"
					data-label={capitalCase(column)}
				>
					{match(column)
						.with('birthdate', () => birthdate)
						.with('phone', () => phoneNumber)
						.with('channel', () => <ChannelForm contact={contact} />)
						.with('instagramHandle', () =>
							contact.instagramHandle ? (
								<Link
									to={`https://instagram.com/${contact.instagramHandle?.startsWith('@') ? contact.instagramHandle.substring(1) : contact.instagramHandle}`}
									className={buttonVariants({variant: 'link', shape: 'sharp'})}
									target="_blank"
								>
									{contact.instagramHandle}
								</Link>
							) : (
								<MinusIcon className="w-4 h-auto text-gray-500" />
							),
						)
						.with('tags', () =>
							contactTags.length > 0 ? (
								<div className="flex flex-wrap gap-2">
									{contactTags.map(contactTag => (
										<ContactTagForm
											contactTag={contactTag}
											key={contactTag.id}
										/>
									))}
									<CreateContactTagForm contactId={contact.id} />
								</div>
							) : (
								<div className="flex w-full h-full items-center gap-1">
									<MinusIcon className="w-6 h-auto text-gray-400 mx-auto" />
									<CreateContactTagForm contactId={contact.id} />
								</div>
							),
						)
						.otherwise(
							() =>
								// @ts-ignore
								contact[column] || (
									<MinusIcon className="w-6 h-auto text-gray-400 mx-auto" />
								),
						)}
				</TableCell>
			))}
			{customFields.map(customField => (
				<TableCell
					key={customField.id}
					className="td"
					scope="row"
					data-label={customField.label}
				>
					<CustomField
						customField={customField}
						contactId={contact.id}
						center
					/>
				</TableCell>
			))}
			<TableCell className="td" scope="row" data-label="Actions">
				<div className="flex items-center justify-end gap-3">
					<Button
						type="button"
						variant="link"
						className="size-5 !p-0 text-secondary-700 hover:text-primary items-center justify-center"
						onClick={() => setContactId(contact.id)}
					>
						<span className="sr-only">View</span>
						<ArrowExpandIcon className="w-full h-full" />
					</Button>
					<Link
						to={
							page
								? `/contacts/${contact.id}/edit?page=${page}`
								: `/contacts/${contact.id}/edit`
						}
						prefetch="intent"
					>
						<EditIcon className="size-5" />
						<span className="sr-only">Edit {fullName}</span>
					</Link>
					<Button
						type="button"
						variant="link"
						onClick={() => setOpen(true)}
						className="size-5 !p-0 items-center justify-center text-destructive group focus:outline-none"
					>
						<TrashIcon className="w-full h-full group-hover:text-red-700" />
						<span className="sr-only">Delete</span>
					</Button>
					<ConfirmDeleteDialog
						id={contact.id}
						open={open}
						setOpen={setOpen}
						resource="contact"
					/>
				</div>
			</TableCell>
		</TableRow>
	)
}
