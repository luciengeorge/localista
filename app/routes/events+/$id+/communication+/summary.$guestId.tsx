import {invariantResponse} from '@epic-web/invariant'
import {Alert01Icon, Cancel01Icon, MinusSignIcon} from '@hugeicons/react'
import {Channel, Rsvp, TemplateType} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData, useRouteError} from '@remix-run/react'
import {capitalCase} from 'change-case'
import * as QrCode from 'qrcode'
import {useEffect, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {match} from 'ts-pattern'
import {ContactAvatar} from '~/components/contacts/contact-avatar'
import {CustomContactPanelData} from '~/components/custom_contact_panel_data'
import {EmailCampaignPreview} from '~/components/email_campaign_preview'
import {Error} from '~/components/error'
import {GeneralErrorBoundary} from '~/components/general_error_boundary'
import RatingInput from '~/components/rating_input'
import {Badge} from '~/components/ui/badge'
import {buttonVariants} from '~/components/ui/button'
import {
	ResponsiveSheet,
	ResponsiveSheetContent,
	ResponsiveSheetDescription,
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
	ResponsiveSheetTrigger,
} from '~/components/ui/responsive-sheet'
import {ScrollArea} from '~/components/ui/scroll-area'
import {Separator} from '~/components/ui/separator'
import {useBreakpoint} from '~/hooks/use-breakpoint'
import {captureError} from '~/utils/analytics/appsignal.client'
import {requireUser} from '~/utils/auth/auth.server'
import {upsertCommunication} from '~/utils/communication/communication.server'
import {CAMPAIGN_TEMPLATES} from '~/utils/communication/emails/schemas'
import {prisma} from '~/utils/data/db.server'
import {formatDate} from '~/utils/date-time/date-time'
import {
	GDI_LIVE_EVENT_ID,
	REMINDER_LIVE_EVENT_ID,
} from '~/utils/events/events.server'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>
export async function loader({request, params}: LoaderFunctionArgs) {
	const {user, client} = await requireUser(request)
	const guestId = params.guestId
	const eventId = params.id
	invariantResponse(guestId, 'No guest id provided', {status: 400})
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
		},
		select: {
			id: true,
			title: true,
			description: true,
			address: true,
			externalLandingPageUrl: true,
			startDate: true,
			endDate: true,
			campaignSentAt: true,
			timezone: true,
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
						take: 1,
					},
				},
			},
			templates: {
				select: {
					id: true,
				},
				where: {
					type: {
						in: CAMPAIGN_TEMPLATES,
					},
				},
			},
			client: {
				select: {
					slug: true,
					defaultEmailAccount: {
						select: {
							id: true,
							email: true,
							user: {
								select: {
									firstName: true,
									lastName: true,
								},
							},
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'No event found', {status: 404})

	const emailAccount =
		event.client.defaultEmailAccount ||
		(await prisma.emailAccount.findUnique({
			where: {userId: user.id},
			select: {
				id: true,
				email: true,
				user: {select: {firstName: true, lastName: true}},
			},
		}))

	if (event.templates.length > 0) {
		await Promise.all(
			event.templates.map(template =>
				upsertCommunication({
					guestId,
					templateId: template.id,
				}),
			),
		)
	}

	const guest = await prisma.guest.findUnique({
		where: {
			id: guestId,
			eventId,
		},
		select: {
			id: true,
			channel: true,
			rsvp: true,
			token: true,
			notes: true,
			rating: true,
			eventId: true,
			createdAt: true,
			eventCheckIns: {
				select: {
					id: true,
					checkedInAt: true,
					checkedOutAt: true,
				},
			},
			communications: {
				select: {
					id: true,
					rawBody: true,
					messageId: true,
					subject: true,
					previewText: true,
					body: true,
					template: {
						select: {
							subject: true,
							rawBody: true,
							type: true,
							previewText: true,
							body: true,
						},
					},
				},
				where: {
					OR: [
						{
							messageId: {not: null},
						},
						{
							guest: {
								rsvp: Rsvp.PENDING,
							},
							template: {
								type: {
									in: [TemplateType.INVITATION, TemplateType.FOLLOW_UP],
								},
							},
						},
						{
							guest: {
								rsvp: {
									in: [Rsvp.YES],
								},
							},
							template: {
								type: TemplateType.REMINDER,
							},
						},
						{
							guest: {
								eventCheckIns: {
									some: {},
								},
							},
							template: {
								type: TemplateType.POST_EVENT,
							},
						},
					],
				},
			},
			contact: {
				select: {
					id: true,
					email: true,
					firstName: true,
					lastName: true,
					phone: true,
					instagramHandle: true,
					description: true,
					birthdate: true,
					preferredCommunicationChannel: true,
					contactTags: {
						select: {
							id: true,
							tag: {
								select: {
									name: true,
								},
							},
						},
					},
					contactCustomFields: {
						select: {
							id: true,
							data: true,
							contactId: true,
							customFieldId: true,
						},
					},
					image: {
						select: {
							id: true,
							variants: {
								select: {
									url: true,
								},
								take: 1,
							},
						},
					},
				},
			},
		},
	})
	invariantResponse(guest, 'No guest found', {status: 404})

	const customFields = await prisma.customField.findMany({
		where: {
			clientId: client.id,
		},
		select: {
			id: true,
			name: true,
			label: true,
			datatype: true,
			defaultData: true,
		},
	})
	const actualGuest =
		eventId === REMINDER_LIVE_EVENT_ID
			? await prisma.guest.findUnique({
					where: {
						eventId_contactId: {
							eventId: GDI_LIVE_EVENT_ID,
							contactId: guest.contact.id,
						},
						rsvp: Rsvp.YES,
					},
					select: {id: true},
				})
			: null
	const qrCodeUrl = await QrCode.toDataURL(
		eventId === REMINDER_LIVE_EVENT_ID && actualGuest?.id
			? actualGuest.id
			: guest.id,
	)
	const checkedIn = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
	)
	const checkedOut = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
	)

	return {
		guest: {
			...guest,
			checkedIn,
			checkedOut,
			pending: !checkedIn && !checkedOut,
		},
		user,
		event,
		emailAccount,
		qrCodeUrl,
		customFields,
	}
}

export default function SummaryGuestCommunication() {
	const {guest, customFields} = useLoaderData<typeof loader>()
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
								<Alert01Icon variant="solid" className="text-warning size-14" />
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

export function ErrorBoundary() {
	const error = useRouteError()

	if (error) captureError?.(error)
	return (
		<GeneralErrorBoundary
			statusHandlers={{
				404: () => (
					<Error statusCode={404}>
						<Error.Title>Page not found</Error.Title>
						<Error.Message>
							The page you're looking for doesn't exist
						</Error.Message>
						<Error.CTA to="/">Go back home</Error.CTA>
					</Error>
				),
			}}
			unexpectedErrorHandler={() => (
				<Error statusCode={500}>
					<Error.Title>Sorry, something went wrong</Error.Title>
					<Error.Message>
						We're working on getting this fixed as soon as we can
					</Error.Message>
					<Error.CTA to="/">Go back home</Error.CTA>
				</Error>
			)}
		/>
	)
}
