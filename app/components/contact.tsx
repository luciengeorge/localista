import {MinusSignIcon} from '@hugeicons/react'
import {Await, Link} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {Suspense} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {type LoaderReturnType, serialize} from '~/routes/contacts+'
import {cn, formatDate} from '~/utils/misc'
import {Badge} from './badge'
import {ContactAvatar} from './contact_avatar'
import {CustomContactPanelData} from './custom_contact_panel_data'
import {buttonVariants} from './ui/button'
import {SheetHeader, SheetTitle} from './ui/sheet'

export function Contact({
	contact,
	noHeader,
}: {
	contact: LoaderReturnType['contact']
	noHeader?: boolean
}) {
	if (!contact) return null

	return (
		<Suspense>
			<Await resolve={contact}>
				{contact =>
					contact ? (
						<>
							<div className="pb-1 sm:pb-6">
								<div>
									{noHeader ? null : (
										<SheetHeader>
											<div className="flex items-center justify-between gap-3">
												<div className="flex items-center gap-3">
													<ContactAvatar
														contact={contact}
														className={cn(
															'font-semibold text-secondary size-20',
														)}
													/>
													<div className="flex flex-col">
														<SheetTitle
															id="slide-over-heading"
															className="text-xl font-bold text-gray-900 sm:text-2xl"
														>
															{capitalCase(
																`${contact.firstName} ${contact.lastName || ''}`,
															).trim()}
														</SheetTitle>
														<Link
															to={`mailto:${contact.email}`}
															className="text-sm text-gray-500"
														>
															{contact.email}
														</Link>
													</div>
												</div>
												<Link
													to={serialize({contactId: contact.id, edit: true})}
													prefetch="intent"
													preventScrollReset
													className={buttonVariants({variant: 'default'})}
												>
													Edit
												</Link>
											</div>
										</SheetHeader>
									)}
									<div className="px-4 py-5 sm:px-0 sm:py-0">
										<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
											<div className="sm:flex sm:px-6 sm:py-5 items-center justify-between">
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
											<div className="sm:flex sm:px-6 sm:py-5 items-center justify-between">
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
											<div className="sm:flex sm:px-6 sm:py-5 items-center justify-between">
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
											<div className="sm:flex sm:px-6 sm:py-5 items-center justify-between">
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
											<div className="sm:flex sm:px-6 sm:py-5 items-center justify-between">
												<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
													Tags
												</dt>
												<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0">
													{contact.contactTags.length === 0 ? (
														<MinusSignIcon className="text-gray-400" />
													) : (
														<div className="flex flex-wrap gap-2">
															{contact.contactTags.map(contactTag => (
																<Badge key={contactTag.id}>
																	{contactTag.tag.name}
																</Badge>
															))}
														</div>
													)}
												</dd>
											</div>
											{contact?.client.customFields.map(customField => (
												<CustomContactPanelData
													customField={customField}
													contactId={contact?.id}
													key={customField.id}
												/>
											))}
										</dl>
									</div>
								</div>
							</div>
						</>
					) : null
				}
			</Await>
		</Suspense>
	)
}
