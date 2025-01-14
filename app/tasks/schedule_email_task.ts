import {Rsvp, TemplateType} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {differenceInSeconds} from 'date-fns'
import {computeSendAt} from '~/utils/campaign.server'
import {upsertCommunication} from '~/utils/communication.server'
import {prisma} from '~/utils/db.server'
import {shouldSkipEmail} from '~/utils/emails/helpers.server'
import {sendEmailTask} from './send_email_task'

type ScheduleEmailTaskPayload = {
	guestId: string
	eventId: string
	userId: string
}

const emails = [
	'c.duclos@dnapartners.fr',
	'garlej@me.com',
	'jeremy.berger@hotmail.fr',
	'sob.sasu@gmail.com',
	'mvsadoun@orange.fr',
	'olivia.schmoll@gmail.com',
	's.daniel@dnapartners.fr',
	'eleonore@dayplus.fr',
	'nm@nadiamarouani.com',
	's.nemarq@dnapartners.fr',
	'francis@alegria.tech',
	'lionel.sadoun@gmail.com',
	'domitille.bissonbayeul@gmail.com',
	'nicolas@mpcmaison.com',
	'sornin.clement@gmail.com',
	'c.moulin@acciplus.net',
	'kazzazlana@gmail.com',
	'marine.mnnt@gmail.com',
	'rebecca@localista.club',
	'arthurpers1@gmail.com',
	'marie@dayplus.fr',
	'eleonoredecourson@gmail.com',
	'yoann@snowball.xyz',
	'elirongrumbach@hotmail.fr',
	'emoisykirschbaum@gmail.com',
	'alexis.floirac@yahoo.fr',
	'serendipity5731@gmail.com',
	'tamimdaoudi@gmail.com',
	'marie.harder@hotmail.fr',
	'apartsegales.lepodcast@gmail.com',
	'joly.michael@gmail.com',
	'contact@sphere-audition.fr',
	'sarahmorelieras@yahoo.fr',
	'droth69@gmail.com',
	'lauren@kapi.club',
	'martinfarcy@hotmail.com',
	'francescataisedm@gmail.com',
	'remy.bendayan@gmail.com',
].map(email => email.toLowerCase())

export const scheduleEmailTask = task({
	id: 'schedule-email',
	run: async ({guestId, eventId, userId}: ScheduleEmailTaskPayload) => {
		const guestCommunications = await logger.trace(
			'count-guest-communications',
			async function (span) {
				span.setAttribute('guest.id', guestId)
				return await prisma.communication.count({
					where: {guestId},
				})
			},
		)
		const templates = await logger.trace(
			'fetch-templates',
			async function (span) {
				span.setAttribute('event.id', eventId)
				return await prisma.template.findMany({
					where: {
						eventId,
					},
					select: {
						id: true,
					},
				})
			},
		)
		if (guestCommunications !== templates.length) {
			await Promise.all(
				templates.map(template =>
					upsertCommunication({
						guestId,
						templateId: template.id,
					}),
				),
			)
		}
		const guest = await logger.trace('fetch-guest', async function (span) {
			span.setAttribute('guest.id', guestId)
			return await prisma.guest.findUnique({
				where: {id: guestId},
				select: {
					id: true,
					rsvp: true,
					contact: {
						select: {
							email: true,
						},
					},
					communications: {
						select: {
							id: true,
							messageId: true,
							template: {
								select: {
									type: true,
								},
							},
						},
						where: {messageId: null},
						orderBy: {
							template: {
								type: 'asc',
							},
						},
					},
				},
			})
		})
		if (!guest) {
			logger.error('Guest not found', {guestId})
			throw new Error('Guest not found')
		}

		const event = await logger.trace('fetch-event', async function (span) {
			span.setAttribute('event.id', eventId)
			return await prisma.event.findUnique({
				where: {id: eventId},
				select: {
					id: true,
					cancelledAt: true,
				},
			})
		})
		if (!event) {
			logger.error('Event not found', {eventId})
			throw new Error('Event not found')
		}
		if (emails.includes(guest.contact.email.toLowerCase())) {
			console.log('Skipping email because guest already received it', {
				guestId: guest.id,
			})
			return
		}

		if (guest.rsvp !== Rsvp.YES) {
			return
		}

		for (const communication of guest.communications) {
			if (communication.template.type !== TemplateType.REMINDER) {
				continue
			}
			const skipEmail = shouldSkipEmail({
				guest,
				event,
				communication,
			})
			if (skipEmail) continue

			const sendAt = await computeSendAt({
				communicationId: communication.id,
			})

			if (!sendAt) {
				await sendEmailTask.trigger({
					guestId,
					eventId,
					communicationId: communication.id,
					userId,
				})
			} else {
				const result = await sendEmailTask.trigger(
					{
						guestId,
						eventId,
						communicationId: communication.id,
						userId,
					},
					{
						delay: sendAt,
						ttl:
							Math.abs(differenceInSeconds(sendAt, new Date())) + 60 * 60 * 24,
					},
				)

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
	},
})
