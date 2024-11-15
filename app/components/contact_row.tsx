import {
	ArrowExpandIcon,
	Delete02Icon,
	MinusSignIcon,
	PencilEdit02Icon,
} from '@hugeicons/react'
import {type SerializeFrom} from '@remix-run/node'
import {Link, useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useCallback, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {match} from 'ts-pattern'
import {type action as createCustomTagAction} from '~/routes/contacts+/$id+/contactTags'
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
import {Button, buttonVariants} from './ui/button'
import {TableCell, TableRow} from './ui/table'

function useOptimisticTags({contact}: {contact: EditableContact}) {
	const contactTags = contact.contactTags
	const fetcher = useFetcher<typeof createCustomTagAction>({
		key: `${TOGGLE_COLUMN_INTENT}-${contact.id}`,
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
	visibleColumns,
	selectedContactIds,
	setSelectedContactIds,
}: {
	contact: SerializeFrom<EditableContact>
	page?: number
	visibleColumns: string[]
	selectedContactIds: string[]
	setSelectedContactIds: React.Dispatch<React.SetStateAction<string[]>>
}) {
	const [, setContactId] = useQueryState('contactId')
	const customFields = contact.client.customFields
	const [open, setOpen] = useState(false)
	const birthdate = contact.birthdate ? (
		new Date(contact.birthdate).toLocaleDateString('en-US', {
			month: 'long',
			day: 'numeric',
			year: 'numeric',
		})
	) : (
		<MinusSignIcon className="w-4 h-auto text-gray-500" />
	)
	const phoneNumber = contact.phone ? (
		parsePhoneNumber(contact.phone)?.formatInternational() || contact.phone
	) : (
		<MinusSignIcon className="w-4 h-auto text-gray-500" />
	)
	const fullName = capitalCase(`${contact.firstName} ${contact.lastName}`)
	const contactTags = useOptimisticTags({contact})
	const onChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			setSelectedContactIds(prev => {
				if (e.target.checked) {
					return [...prev, contact.id]
				} else {
					return prev.filter(id => id !== contact.id)
				}
			})
		},
		[contact.id, setSelectedContactIds],
	)

	return (
		<TableRow>
			<TableCell className="td relative px-7 sm:w-12 sm:px-6" scope="row">
				{selectedContactIds.includes(contact.id) ? (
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
					checked={selectedContactIds.includes(contact.id)}
					onChange={onChange}
				/>
			</TableCell>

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
									className={cn(
										buttonVariants({variant: 'link', shape: 'sharp'}),
										'px-0',
									)}
									target="_blank"
								>
									{contact.instagramHandle}
								</Link>
							) : (
								<MinusSignIcon className="w-4 h-auto text-gray-500" />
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
								<div className="flex w-full h-full items-center justify-start gap-1">
									<MinusSignIcon className="w-6 h-auto text-gray-400 order-2 md:order-1" />
									<CreateContactTagForm contactId={contact.id} />
								</div>
							),
						)
						.otherwise(
							() =>
								// @ts-ignore
								contact[column] || (
									<MinusSignIcon className="w-6 h-auto text-gray-400 ml:auto md:mx-auto" />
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
						className="size-5 !p-0 text-secondary-700 hover:text-primary justify-center"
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
						<PencilEdit02Icon className="size-5" />
						<span className="sr-only">Edit {fullName}</span>
					</Link>
					<Button
						type="button"
						variant="link"
						onClick={() => setOpen(true)}
						className="size-5 !p-0 justify-center text-destructive group focus:outline-none"
					>
						<Delete02Icon className="w-full h-full group-hover:text-red-700" />
						<span className="sr-only">Delete</span>
					</Button>
					<ConfirmDeleteDialog
						id={contact.id}
						open={open}
						setOpen={setOpen}
						resource="contact"
						path={`/api/contacts/${contact.id}`}
					/>
				</div>
			</TableCell>
		</TableRow>
	)
}
