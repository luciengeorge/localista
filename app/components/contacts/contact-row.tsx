import PenIcon from '@/components/icons/pen-icon'
import {type action as createCustomTagAction} from '@/routes/api+/contacts+/$id.contactTags'
import {
	type ContactSchema,
	type EditableContact,
} from '@/utils/contacts/schemas'
import {cn} from '@/utils/misc/misc'
import {
	ArrowExpandIcon,
	CorporateIcon,
	Delete02Icon,
	MinusSignIcon,
} from '@hugeicons/react'
import {type CustomField as CustomFieldModel} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useCallback, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {Link, useFetcher} from 'react-router'
import {match} from 'ts-pattern'
import {type LoaderReturnType, serialize} from '~/app/routes/contacts+/route'
import {ChannelForm} from '../channel-form'
import {ConfirmDeleteDialog} from '../confirm_delete_dialog'
import {CustomField} from '../custom_field'
import {Button, buttonVariants} from '../ui/button'
import {TableCell, TableRow} from '../ui/table'
import {ContactAvatar} from './contact-avatar'
import {ContactTagForm} from './contact_tag_form'
import {
	CreateContactTagForm,
	TOGGLE_COLUMN_INTENT,
} from './create_contact_tag_form'

function useOptimisticTags({
	contact,
}: {
	contact: LoaderReturnType['contacts'][number]
}) {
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
	visibleCustomFields,
	selectedContactIds,
	setSelectedContactIds,
	query,
}: {
	contact: LoaderReturnType['contacts'][number]
	page?: number
	visibleColumns:
		| Array<keyof typeof ContactSchema.shape>
		| Array<keyof EditableContact>
	visibleCustomFields: Array<
		Pick<CustomFieldModel, 'id' | 'name' | 'label' | 'datatype' | 'defaultData'>
	>
	selectedContactIds: string[]
	setSelectedContactIds: React.Dispatch<React.SetStateAction<string[]>>
	query: string | null
}) {
	const [open, setOpen] = useState(false)
	const birthdate = contact.birthdate ? (
		new Date(contact.birthdate).toLocaleDateString('en-US', {
			month: 'long',
			day: 'numeric',
			year: 'numeric',
		})
	) : (
		<MinusSignIcon className="h-auto w-4 text-gray-500" />
	)
	const phoneNumber = contact.phone ? (
		parsePhoneNumber(contact.phone)?.formatInternational() || contact.phone
	) : (
		<MinusSignIcon className="h-auto w-4 text-gray-500" />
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
					<div className="absolute inset-y-0 left-0 w-0.5 bg-primary" />
				) : null}
				<label htmlFor="select" className="sr-only">
					select {capitalCase(`${contact.firstName} ${contact.lastName}`)}
				</label>
				<input
					id="select"
					type="checkbox"
					className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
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
						.with('preferredCommunicationChannel', () => (
							<ChannelForm contact={contact} />
						))
						.with('instagramHandle', () =>
							contact.instagramHandle ? (
								<Link
									to={`https://instagram.com/${contact.instagramHandle?.startsWith('@') ? contact.instagramHandle.substring(1) : contact.instagramHandle}`}
									className={cn(
										buttonVariants({variant: 'link', shape: 'sharp'}),
										'px-0',
									)}
									target="_blank"
									rel="noreferrer"
								>
									{contact.instagramHandle}
								</Link>
							) : (
								<MinusSignIcon className="h-auto w-4 text-gray-500" />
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
								<div className="flex h-full w-full items-center justify-start gap-1">
									<MinusSignIcon className="order-2 h-auto w-6 text-gray-400 md:order-1" />
									<CreateContactTagForm contactId={contact.id} />
								</div>
							),
						)
						.with('owner', () =>
							contact?.owner ? (
								<span>
									{capitalCase(
										`${contact.owner.firstName} ${contact.owner.lastName}`,
									)}
								</span>
							) : (
								<MinusSignIcon className="ml:auto h-auto w-6 text-gray-400 md:mx-auto" />
							),
						)
						.with('company', () =>
							contact?.company ? (
								<div className="flex items-center gap-2">
									{contact.company.logoUrl ? (
										<img
											src={contact.company.logoUrl}
											alt={contact.company.name}
											className="size-4 rounded"
										/>
									) : (
										<CorporateIcon className="size-4" strokeWidth={2} />
									)}
									<div className="relative isolate">
										<span
											className={cn('font-heading', {
												'hover:text-primary': contact.company.linkedinUrl,
											})}
										>
											{contact.company.name}
										</span>
										{contact.company.linkedinUrl ? (
											<Link
												to={contact.company.linkedinUrl}
												target="_blank"
												rel="noreferrer"
												className="absolute inset-0"
											>
												<span className="sr-only">LinkedIn URL</span>
											</Link>
										) : null}
									</div>
								</div>
							) : (
								<MinusSignIcon className="ml:auto h-auto w-6 text-gray-400 md:mx-auto" />
							),
						)
						.with('linkedinProfileUrl', () =>
							contact.linkedinProfileUrl ? (
								<Link
									to={contact.linkedinProfileUrl}
									target="_blank"
									rel="noreferrer"
								>
									{contact.linkedinProfileUrl}
								</Link>
							) : (
								<MinusSignIcon className="ml:auto h-auto w-6 text-gray-400 md:mx-auto" />
							),
						)
						.otherwise(() =>
							column in contact ? (
								// @ts-expect-error - contact is of type EditableContact
								contact[column]
							) : (
								<MinusSignIcon className="ml:auto h-auto w-6 text-gray-400 md:mx-auto" />
							),
						)}
				</TableCell>
			))}
			{visibleCustomFields.map(customField => (
				<TableCell
					key={customField.id}
					className="td"
					scope="row"
					data-label={customField.label}
				>
					<CustomField
						customField={customField}
						contactId={contact.id}
						contactCustomFields={contact.contactCustomFields}
						center
					/>
				</TableCell>
			))}
			<TableCell className="td" scope="row" data-label="Actions">
				<div className="flex items-center justify-end gap-3">
					<Link
						className={cn(
							buttonVariants({variant: 'link'}),
							'size-5 justify-center !p-0 text-accent-foreground hover:text-primary',
						)}
						prefetch="intent"
						to={`/contacts/${contact.id}${serialize({page, q: query})}`}
						preventScrollReset
					>
						<span className="sr-only">View</span>
						<ArrowExpandIcon className="h-full w-full" />
					</Link>
					<Link
						to={`/contacts/${contact.id}/edit${serialize({page, q: query})}`}
						prefetch="intent"
						preventScrollReset
					>
						<PenIcon className="size-5" />
						<span className="sr-only">Edit {fullName}</span>
					</Link>
					<Button
						type="button"
						variant="link"
						onClick={() => setOpen(true)}
						className="group size-5 justify-center !p-0 text-destructive focus:outline-none"
					>
						<Delete02Icon className="h-full w-full group-hover:text-destructive/90" />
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
