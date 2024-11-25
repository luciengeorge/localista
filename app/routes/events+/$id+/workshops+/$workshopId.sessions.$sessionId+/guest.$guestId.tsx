import {MinusSignIcon} from '@hugeicons/react'
import {Link, useLoaderData, useNavigate} from '@remix-run/react'
import {useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'

import {CustomContactPanelData} from '~/components/custom_contact_panel_data'
import {Badge} from '~/components/ui/badge'
import {ScrollArea} from '~/components/ui/scroll-area'
import {Sheet, SheetContent, SheetHeader} from '~/components/ui/sheet'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {formatDate} from '~/utils/misc'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {prisma} from '~/utils/db.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const {id: eventId, guestId} = params

	invariantResponse(guestId, 'Guest ID is required', {status: 400})
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const guest = await prisma.guest.findFirst({
		where: {id: guestId, eventId},
		select: {
			id: true,
			contact: {
				select: {
					id: true,
					client: {
						select: {
							customFields: true,
						},
					},
					phone: true,
					email: true,
					description: true,
					birthdate: true,
					instagramHandle: true,
					contactCustomFields: true,
					contactTags: {
						select: {
							id: true,
							tag: true,
						},
					},
				},
			},
		},
	})

	invariantResponse(guest, 'Guest not found', {status: 404})

	return {guest}
}

export function GuestDetails() {
	const {guest} = useLoaderData<typeof loader>()
	const navigate = useNavigate()

	const contact = guest.contact

	const [open, setOpen] = useState(true)
	const breakpoint = useBreakpoint()

	return (
		<Sheet
			open={open}
			onOpenChange={open => {
				if (!open) {
					navigate('../')
					setOpen(false)
				}
			}}
		>
			<SheetContent
				className="bg-white rounded-t-3xl md:rounded-none height-85 md:fullscreen flex flex-col p-0"
				side={breakpoint.md ? 'right' : 'bottom'}
				forceMount
			>
				<SheetHeader className="flex items-center gap-x-2"></SheetHeader>
				<>
					<ScrollArea className="w-full h-1/2 flex-grow">
						<div className="flex flex-col gap-y-2">
							<div className="py-5 sm:px-0 sm:py-0">
								<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
									<div className="sm:flex sm:px-6 sm:py-5 items-center">
										<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
											Email
										</dt>
										<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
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
									{contact.client.customFields.map(customField => (
										<CustomContactPanelData
											key={customField.id}
											customField={customField}
											contactId={contact.id}
											loading={false}
										/>
									))}
								</dl>
							</div>
						</div>
					</ScrollArea>
				</>
			</SheetContent>
		</Sheet>
	)
}
