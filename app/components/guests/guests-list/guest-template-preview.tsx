import {Alert01Icon, Cancel01Icon, MinusSignIcon} from '@hugeicons/react'
import {Channel} from '@prisma/client'
import {Link, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useEffect, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {match} from 'ts-pattern'
import {EmailCampaignPreview} from '~/components/email_campaign_preview'
import {useBreakpoint} from '~/hooks/use-breakpoint'
import {type loader as campaignSummaryGuestLoader} from '~/routes/events+/$id+/communication+/summary.$guestId'
import {formatDate} from '~/utils/date-time/date-time'
import {ContactAvatar} from '../../contacts/contact_avatar'
import {CustomContactPanelData} from '../../custom_contact_panel_data'
import RatingInput from '../../rating_input'
import {Badge} from '../../ui/badge'
import {buttonVariants} from '../../ui/button'
import {
	ResponsiveSheet,
	ResponsiveSheetContent,
	ResponsiveSheetDescription,
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
	ResponsiveSheetTrigger,
} from '../../ui/responsive-sheet'
import {ScrollArea} from '../../ui/scroll-area'
import {Separator} from '../../ui/separator'

export function GuestTemplatePreview() {
	const {guest, customFields} =
		useLoaderData<typeof campaignSummaryGuestLoader>()
	const contact = guest.contact
	const [open, setOpen] = useState(false)
	const breakpoint = useBreakpoint()

	useEffect(() => {
		if (breakpoint.lg) {
			setOpen(false)
		}
	}, [breakpoint.lg])

	return (
		<ResponsiveSheet open={open} onOpenChange={setOpen}>
			<div className="flex flex-col">
				<div className="bg-accent p-3 rounded-t-lg relative">
					<Link to=".." className="absolute lg:hidden top-3 right-3">
						<span className="sr-only">close</span>
						<Cancel01Icon className="size-4 text-gray-500 hover:text-black" />
					</Link>
					<div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3">
						<div className="flex items-center gap-3">
							<div className="relative">
								<ContactAvatar
									contact={contact}
									className="size-20"
									fallbackClassName="!text-xl"
								/>
							</div>
							<div className="shrink-0">
								<h3 className="text-lg font-semibold">
									{contact.firstName} {contact.lastName}
								</h3>
								<p className="text-sm text-secondary-700">{contact.email}</p>
							</div>
						</div>
						<div className="flex justify-end w-full">
							<ResponsiveSheetTrigger
								className={buttonVariants({variant: 'default'})}
							>
								See details
							</ResponsiveSheetTrigger>
						</div>
					</div>
				</div>
				<div className="p-3 rounded-lg grow space-y-3">
					{match(guest.channel)
						.with(Channel.EMAIL, () => (
							<EmailCampaignPreview guest={guest} customFields={customFields} />
						))
						.otherwise(channel => (
							<div className="flex flex-col items-center justify-center size-full py-6 gap-3">
								<Alert01Icon
									variant="solid"
									className="text-amber-500 size-14"
								/>
								<h4 className="text-secondary-700">
									At the moment, we don't support {capitalCase(channel)}{' '}
									communication.
								</h4>
							</div>
						))}
				</div>
			</div>

			<ResponsiveSheetContent className="height-95 md:!h-auto flex flex-col">
				<ResponsiveSheetHeader className="text-left">
					<ResponsiveSheetTitle className="flex items-center gap-3">
						{contact?.firstName} {contact.lastName}
					</ResponsiveSheetTitle>
					<ResponsiveSheetDescription>
						About the contact
					</ResponsiveSheetDescription>
				</ResponsiveSheetHeader>
				<Separator />
				<ScrollArea className="w-full flex-grow">
					<div className="flex flex-col gap-y-2">
						<div className="py-5 sm:px-0 sm:py-0">
							<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Lead Score
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										<RatingInput
											value={guest?.rating?.toString() ?? undefined}
											viewOnly
										/>
									</dd>
								</div>

								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Email
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
										<Link
											to={`mailto:${contact.email}`}
											className="text-sm text-gray-500"
										>
											{contact.email}
										</Link>
									</dd>
								</div>

								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Bio
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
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

								{customFields.map(customField => (
									<CustomContactPanelData
										customField={customField}
										contactCustomFields={contact.contactCustomFields}
										contactId={contact?.id}
										key={customField.id}
									/>
								))}
							</dl>
						</div>
					</div>
				</ScrollArea>
			</ResponsiveSheetContent>
		</ResponsiveSheet>
	)
}
