import {MinusSignIcon} from '@hugeicons/react'
import {Link, useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useCallback, useEffect} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {type loader} from '~/routes/api+/contacts+/$id'
import {cn, formatDate} from '~/utils/misc'
import {ContactAvatar} from './contact_avatar'
import {CustomContactPanelData} from './custom_contact_panel_data'
import {Badge} from './ui/badge'
import {Sheet, SheetContent, SheetHeader, SheetTitle} from './ui/sheet'

export function ContactPanel() {
	const fetcher = useFetcher<typeof loader>()
	const [contactId, setContactId] = useQueryState('contactId')

	useEffect(() => {
		if (!contactId) return
		if (
			fetcher.state === 'idle' &&
			(!fetcher.data || fetcher.data.contact.id !== contactId)
		) {
			fetcher.load(`/api/contacts/${contactId}`)
		}
	}, [contactId, fetcher])

	const data = fetcher.data
	const contact = data?.contact
	const loading =
		fetcher.state !== 'idle' ||
		!contact ||
		(contact.id !== contactId && contactId !== null)

	const onOpenChange = useCallback(
		(open: boolean) => {
			if (!open) {
				setContactId(null)
			}
		},
		[setContactId],
	)

	return (
		<Sheet open={!!contactId} onOpenChange={onOpenChange}>
			<SheetContent className="overflow-scroll bg-white">
				<SheetTitle className="sr-only">
					{contact?.firstName} {contact?.lastName}
				</SheetTitle>
				<div className="pb-1 sm:pb-6">
					<div className="divide-y divide-gray-200">
						<SheetHeader className="mt-6">
							<div className="pb-6">
								<div className="h-24 bg-secondary-100 sm:h-20 lg:h-28" />
								<div className="-mt-12 flow-root px-4 sm:-mt-8 sm:flex sm:items-end sm:px-6 lg:-mt-16">
									<div>
										<div className="-m-1 flex">
											<div className="inline-flex overflow-hidden rounded-lg border-4 border-secondary-100 h-24 w-24 flex-shrink-0 sm:h-40 sm:w-40 lg:h-48 lg:w-48 bg-white items-center justify-center">
												{loading ? null : (
													<ContactAvatar
														contact={contact}
														className={cn(
															'bg-transparent font-semibold text-secondary',
															contact.image?.variants[0].url
																? 'size-full rounded-none'
																: 'size-10',
														)}
													/>
												)}
											</div>
										</div>
									</div>
									<div className="mt-6 sm:ml-6 sm:flex-1">
										<div className="text-left">
											<div className="flex items-center">
												{loading ? (
													<div className="h-5 grow bg-secondary-300 rounded-full animate-pulse mb-3" />
												) : (
													<h3
														id="slide-over-heading"
														className="text-xl font-bold text-gray-900 sm:text-2xl"
													>
														{capitalCase(
															`${contact.firstName} ${contact.lastName || ''}`,
														).trim()}
													</h3>
												)}
											</div>
											{loading ? (
												<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
											) : (
												<Link
													to={`mailto:${contact.email}`}
													className="text-sm text-gray-500"
												>
													{contact.email}
												</Link>
											)}
										</div>
									</div>
								</div>
							</div>
						</SheetHeader>
						<div className="px-4 py-5 sm:px-0 sm:py-0">
							<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Bio
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										{loading ? (
											<div className="flex flex-col gap-2">
												<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
											</div>
										) : (
											<p>
												{contact.description || (
													<MinusSignIcon className="text-gray-400" />
												)}
											</p>
										)}
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Phone
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										{loading ? (
											<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
										) : (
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
										)}
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Birthday
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										{loading ? (
											<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
										) : (
											<span>
												{contact.birthdate ? (
													<time dateTime={contact.birthdate}>
														{formatDate(contact.birthdate)}
													</time>
												) : (
													<MinusSignIcon className="text-gray-400" />
												)}
											</span>
										)}
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Instagram Handle
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										{loading ? (
											<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
										) : (
											<span>
												{contact.instagramHandle || (
													<MinusSignIcon className="text-gray-400" />
												)}
											</span>
										)}
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Tags
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										{loading ? (
											<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
										) : contact.contactTags.length === 0 ? (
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
										loading={loading}
										contactId={contact?.id}
										key={customField.id}
									/>
								))}
							</dl>
						</div>
					</div>
				</div>
			</SheetContent>
		</Sheet>
	)
}
