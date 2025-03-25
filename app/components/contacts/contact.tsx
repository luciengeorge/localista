import {MinusSignIcon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {parseAsInteger, useQueryState} from 'nuqs'
import {parsePhoneNumber} from 'react-phone-number-input'
import {serialize} from '~/routes/contacts'
import {type LoaderReturnType} from '~/routes/contacts+/$id+/route'
import {formatDate} from '~/utils/date-time/date-time'
import {cn} from '~/utils/misc/misc'
// TODO switch to ui component badge
import {Badge} from '../badge'
import {CustomContactPanelData} from '../custom_contact_panel_data'
import {buttonVariants} from '../ui/button'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '../ui/responsive-sheet'
import {ContactAvatar} from './contact-avatar'

export function Contact({
	contact,
	noHeader,
	customFields,
}: {
	contact: LoaderReturnType['contact']
	customFields: LoaderReturnType['customFields']
	noHeader?: boolean
}) {
	const [q] = useQueryState('q')
	const [page] = useQueryState('page', parseAsInteger.withDefault(1))

	return (
		<>
			{noHeader ? null : (
				<ResponsiveSheetHeader>
					<div className="flex items-center justify-between gap-3">
						<div className="flex items-center gap-3">
							<ContactAvatar
								contact={contact}
								className={cn('font-semibold text-secondary size-20')}
							/>
							<div className="flex flex-col">
								<ResponsiveSheetTitle
									id="slide-over-heading"
									className="text-xl font-bold text-gray-900 sm:text-2xl"
								>
									{capitalCase(
										`${contact.firstName} ${contact.lastName || ''}`,
									).trim()}
								</ResponsiveSheetTitle>
								<Link
									to={`mailto:${contact.email}`}
									className="text-sm text-gray-500"
								>
									{contact.email}
								</Link>
							</div>
						</div>
						<Link
							to={`/contacts/${contact.id}/edit${serialize({q, page})}`}
							prefetch="intent"
							preventScrollReset
							className={buttonVariants({variant: 'default'})}
						>
							Edit
						</Link>
					</div>
				</ResponsiveSheetHeader>
			)}
			<div className="pb-1 sm:pb-6 bg-accent border rounded-md px-2 grow overflow-y-auto">
				<div>
					<div className="px-4 py-5 sm:px-0 sm:py-0">
						<dl className="divide-y divide-gray-200">
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Contact Owner
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 flex items-center">
									<p>
										{contact.ownerId ? (
											`${contact.owner?.firstName} ${contact.owner?.lastName}`
										) : (
											<MinusSignIcon className="text-gray-400" />
										)}
									</p>
								</dd>
							</div>
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Bio
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 flex items-center">
									<p>
										{contact.description || (
											<MinusSignIcon className="text-gray-400" />
										)}
									</p>
								</dd>
							</div>
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Phone
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<span>
										{contact.phone ? (
											<Link to={`tel:${contact.phone}`}>
												{parsePhoneNumber(
													contact.phone,
												)?.formatInternational() || contact.phone}
											</Link>
										) : (
											<MinusSignIcon className="text-gray-400" />
										)}
									</span>
								</dd>
							</div>
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Company
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<span>
										{contact.company?.name || (
											<MinusSignIcon className="text-gray-400" />
										)}
									</span>
								</dd>
							</div>
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Role
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<span>
										{contact.companyPosition || (
											<MinusSignIcon className="text-gray-400" />
										)}
									</span>
								</dd>
							</div>
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Linkedin Profile URL
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<span>
										{contact.linkedinProfileUrl ? (
											<Link to={contact.linkedinProfileUrl}>
												{contact.linkedinProfileUrl}
											</Link>
										) : (
											<MinusSignIcon className="text-gray-400" />
										)}
									</span>
								</dd>
							</div>
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Birthday
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<span>
										{contact.birthdate ? (
											<time dateTime={contact.birthdate}>
												{formatDate(contact.birthdate)}
											</time>
										) : (
											<MinusSignIcon className="text-gray-400" />
										)}
									</span>
								</dd>
							</div>
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Instagram Handle
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									<span>
										{contact.instagramHandle || (
											<MinusSignIcon className="text-gray-400" />
										)}
									</span>
								</dd>
							</div>
							<div className="sm:flex sm:px-4 py-2 sm:py-5 items-center justify-between">
								<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
									Tags
								</dt>
								<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
									{contact.contactTags.length === 0 ? (
										<MinusSignIcon className="text-gray-400" />
									) : (
										<div className="flex flex-wrap gap-2">
											{contact.contactTags.map(contactTag => (
												<Badge key={contactTag.id}>{contactTag.tag.name}</Badge>
											))}
										</div>
									)}
								</dd>
							</div>
							{customFields.map(customField => (
								<CustomContactPanelData
									customField={customField}
									contactId={contact?.id}
									contactCustomFields={contact?.contactCustomFields}
									key={customField.id}
								/>
							))}
						</dl>
					</div>
				</div>
			</div>
		</>
	)
}
