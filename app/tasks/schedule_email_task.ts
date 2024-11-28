import {
	type Address,
	type Client,
	type Contact,
	type EmailAccount,
	type Event,
	type Guest,
	type Template,
	type User,
} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {differenceInSeconds} from 'date-fns'
import {computeSendAt} from '~/utils/campaign.server'
import {prisma} from '~/utils/db.server'
import {sendEmailTask} from './send_email_task'

type GuestType = Pick<Guest, 'id' | 'channel' | 'rsvp' | 'token'> & {
	contact: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email'>
} & {
	communications: {
		template: Pick<
			Template,
			| 'id'
			| 'subject'
			| 'body'
			| 'rawBody'
			| 'previewText'
			| 'type'
			| 'segments'
			| 'reference'
			| 'relativeness'
			| 'timeRelation'
			| 'days'
			| 'sendAt'
		>
		messageId: string | null
		id: string
		clickedAt: Date | null
	}[]
}

type ScheduleEmailTaskPayload = {
	guest: GuestType
	event: Pick<
		Event,
		| 'id'
		| 'title'
		| 'description'
		| 'startDate'
		| 'endDate'
		| 'externalLandingPageUrl'
		| 'cancelledAt'
		| 'timezone'
	> & {
		address: Pick<
			Address,
			'street' | 'street2' | 'city' | 'state' | 'postalCode' | 'country'
		> | null
	} & {
		client: Pick<Client, 'slug'> & {
			defaultEmailAccount:
				| (Pick<EmailAccount, 'id' | 'email' | 'accountId'> & {
						user: Pick<User, 'firstName' | 'lastName'>
				  })
				| null
		}
	}
	user: Pick<User, 'id' | 'firstName' | 'lastName'> & {
		emailAccount: Pick<EmailAccount, 'email' | 'accountId'> | null
	}
}

export const scheduleEmailTask = task({
	id: 'schedule-email',
	run: async ({guest, event, user}: ScheduleEmailTaskPayload) => {
		if (!guest.contact.email) return
		if (event.cancelledAt) return

		for (const communication of guest.communications) {
			const template = communication.template
			const sendAt = await computeSendAt({
				communicationId: communication.id,
			})

			if (!sendAt) {
				await sendEmailTask.trigger({
					guest,
					event,
					template,
					user,
				})
			} else {
				const result = await sendEmailTask.triggerAndWait(
					{
						guest,
						event,
						template,
						user,
					},
					{
						delay: sendAt,
						ttl:
							Math.abs(differenceInSeconds(sendAt, new Date())) + 60 * 60 * 24,
					},
				)
				if (result.id && result.ok) {
					await prisma.communication.update({
						where: {
							id: communication.id,
						},
						data: {
							triggerTaskId: result.id,
						},
					})
				}
			}
		}
	},
})
