import {MinusSignIcon} from '@hugeicons/react'
import {Link, useLoaderData, useNavigate} from '@remix-run/react'
import {useCallback, useEffect, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {Badge} from '~/components/badge'
import {ContactAvatar} from '~/components/contact_avatar'
import {CustomContactPanelData} from '~/components/custom_contact_panel_data'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {loader} from '~/routes/api+/contacts+/$id'
import {cn, formatDate} from '~/utils/misc'

export {loader}

export default function Index() {
	const {contact} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(true)
	const navigate = useNavigate()
	const onOpenChange = useCallback(
		(value: boolean) => {
			setOpen(value)
			if (!value) {
				setTimeout(() => navigate('/contacts'), 300)
			}
		},
		[navigate],
	)

	useEffect(() => {
		console.log(open)
	}, [open])

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent className="overflow-y-auto">
				<div className="pb-1 sm:pb-6">
					<div>
						<SheetHeader>
							<div className="flex items-center gap-3">
								<ContactAvatar
									contact={contact}
									className={cn('font-semibold text-secondary size-20')}
								/>
								<div className="flex flex-col">
									<SheetTitle className="capitalize">
										{contact?.firstName} {contact?.lastName}
									</SheetTitle>
									<Link
										to={`mailto:${contact.email}`}
										className="text-sm text-gray-500"
									>
										{contact.email}
									</Link>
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
										<p>
											{contact.description || (
												<MinusSignIcon className="text-gray-400" />
											)}
										</p>
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Phone
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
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
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Birthday
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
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
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Instagram Handle
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										<span>
											{contact.instagramHandle || (
												<MinusSignIcon className="text-gray-400" />
											)}
										</span>
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Tags
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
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
			</SheetContent>
		</Sheet>
	)
}
