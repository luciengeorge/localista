import {invariantResponse} from '@epic-web/invariant'
import {Rsvp, TemplateType} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useRouteError} from '@remix-run/react'
import * as QrCode from 'qrcode'
import {Error} from '~/components/error'
import {GeneralErrorBoundary} from '~/components/general_error_boundary'
import {GuestTemplatePreview} from '~/components/guest_template_preview'
import {captureError} from '~/utils/appsignal.client'
import {requireUser} from '~/utils/auth.server'
import {upsertCommunication} from '~/utils/communication.server'
import {prisma} from '~/utils/db.server'
import {CAMPAIGN_TEMPLATES} from '~/utils/emails/schemas'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>
export async function loader({request, params}: LoaderFunctionArgs) {
	const {user} = await requireUser(request)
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
					template: {
						type: {
							in: CAMPAIGN_TEMPLATES,
						},
					},
					OR: [
						{
							messageId: {not: null},
						},
						{
							guest: {
								rsvp: {
									in: [Rsvp.PENDING],
								},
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
					client: {
						select: {
							customFields: {
								select: {
									id: true,
									name: true,
									label: true,
									datatype: true,
									defaultData: true,
									contactCustomFields: {
										where: {
											contact: {guests: {some: {id: guestId}}},
										},
										select: {
											id: true,
											data: true,
											contactId: true,
											customFieldId: true,
										},
									},
								},
							},
						},
					},
					contactCustomFields: {
						select: {
							id: true,
							data: true,
							customField: {
								select: {
									id: true,
									name: true,
									datatype: true,
									defaultData: true,
								},
							},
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

	const qrCodeUrl = guest ? await QrCode.toDataURL(guest.id) : null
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
		event,
		emailAccount,
		qrCodeUrl,
	}
}

export default function SummaryGuestCommunication() {
	return <GuestTemplatePreview />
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
