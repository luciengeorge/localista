import {
	type Address,
	type Client,
	type Contact,
	type EmailAccount,
	type Event,
	type EventImage,
	type EventImageVariant,
	type Guest,
	type User,
} from '@prisma/client'
import {render} from '@react-email/render'
import {logger, task} from '@trigger.dev/sdk/v3'
import {EventCancelledEmail} from '~/components/emails/event_cancelled_email'
import {sendEmail as sendEmailEngine} from '~/utils/communication/email-engine/helpers.server'
import {formatAddress} from '~/utils/events/events'
import {createCalendarEvent} from '~/utils/events/events.server'
import {sendEmail} from '~/utils/providers/resend.server'

export const sendEventCancelledEmailTask = task({
	id: 'send-event-cancelled-email',
	run: async ({
		event,
		guest,
	}: {
		event: Pick<
			Event,
			| 'id'
			| 'startDate'
			| 'endDate'
			| 'title'
			| 'description'
			| 'externalLandingPageUrl'
			| 'timezone'
			| 'cancelledAt'
			| 'draft'
			| 'campaignSentAt'
		> & {
			address: Pick<
				Address,
				| 'street'
				| 'street2'
				| 'city'
				| 'state'
				| 'postalCode'
				| 'country'
				| 'latitude'
				| 'longitude'
			> | null
		} & {
			client: Pick<Client, 'id' | 'slug'> & {
				defaultEmailAccount:
					| (Pick<EmailAccount, 'email' | 'accountId'> & {
							user: Pick<User, 'firstName' | 'lastName'>
					  })
					| null
			}
		} & {
			user: Pick<User, 'firstName' | 'lastName' | 'email'>
		} & {
			image:
				| (Pick<EventImage, 'id'> & {
						variants: Pick<EventImageVariant, 'url'>[]
				  })
				| null
		}
		guest: Pick<Guest, 'id'> & {
			contact: Pick<Contact, 'email' | 'firstName' | 'lastName'>
		}
	}) => {
		if (!guest.contact.email) {
			logger.warn('Guest has no email, skipping email', {
				guestId: guest.id,
			})
			return
		}

		if (!event.cancelledAt) {
			logger.warn('Event is not cancelled, or campaign sent, skipping email', {
				eventId: event.id,
			})
			return
		}

		if (event.draft) {
			logger.warn('Event is draft, skipping email', {
				eventId: event.id,
			})
			return
		}

		if (!event.campaignSentAt) {
			logger.warn('Campaign was not sent, skipping email', {
				eventId: event.id,
			})
			return
		}

		const eventContent = await createCalendarEvent({
			id: event.id,
			title: event.title,
			description: event.description || '',
			status: 'CANCELLED',
			location: event.address ? formatAddress(event.address) : '',
			startTime: event.startDate,
			endTime: event.endDate,
			organizer: {
				name: `${event.user.firstName} ${event.user.lastName}`,
				email: event.user.email,
			},
			geo:
				event.address?.latitude && event.address?.longitude
					? {
							lat: event.address.latitude,
							lon: event.address.longitude,
						}
					: undefined,
		})

		if (event.client.defaultEmailAccount) {
			const html = render(<EventCancelledEmail event={event} />)
			const text = render(<EventCancelledEmail event={event} />, {
				plainText: true,
			})

			await sendEmailEngine({
				accountId: event.client.defaultEmailAccount.accountId,
				from: {
					name: `${event.client.defaultEmailAccount.user.firstName} ${event.client.defaultEmailAccount.user.lastName}`,
					address: event.client.defaultEmailAccount.email,
				},
				to: {
					name: `${guest.contact.firstName} ${guest.contact.lastName}`,
					address: guest.contact.email,
				},
				subject: 'Event Cancelled',
				html,
				text,
				attachments: [
					{
						filename: 'event.ics',
						content: eventContent,
						contentType: 'text/calendar',
						contentDisposition: 'attachment',
					},
				],
			})
		} else {
			await sendEmail({
				to: guest.contact.email,
				subject: 'Event Cancelled',
				attachments: [
					{
						filename: 'event.ics',
						content: eventContent,
					},
				],
				react: <EventCancelledEmail event={event} />,
			})
		}
	},
})
