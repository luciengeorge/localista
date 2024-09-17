import {parseWithZod} from '@conform-to/zod'
import {unstable_defineAction as defineAction, json} from '@remix-run/node'
import {format, getTime} from 'date-fns'
import {convert} from 'html-to-text'
import {z} from 'zod'
import {ProviderNameSchema} from '~/components/provider_connection_form'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email_engine.server'
import {formatAddress} from '~/utils/event_address'
import {getDomainUrl} from '~/utils/misc'
import {Mustache} from '~/utils/mustache'
import {createToastHeaders} from '~/utils/toast.server'

const SendEmailSchema = z.object({
	html: z.string(),
	subject: z.string().optional(),
	previewText: z.string().optional(),
	eventId: z.string(),
})

export const action = defineAction(async ({request}) => {
	const {user} = await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	const connection = await prisma.connection.findUnique({
		where: {
			userId_providerName: {
				userId: user.id,
				providerName: ProviderNameSchema.Enum.email,
			},
		},
		select: {
			emailAccount: {
				select: {
					accountId: true,
					email: true,
				},
			},
		},
	})
	if (!connection?.emailAccount?.accountId) {
		return json({status: 'error', message: 'No email account found'} as const, {
			status: 400,
			headers: await createToastHeaders({
				title: 'Error',
				description: 'You must connect your email account first',
				status: 'error',
			}),
		})
	}

	const submission = await parseWithZod(formData, {
		schema: SendEmailSchema.transform(async (data, ctx) => {
			const event = await prisma.event.findUnique({
				where: {
					id: data.eventId,
				},
				select: {
					id: true,
					title: true,
					description: true,
					startDate: true,
					endDate: true,
					address: {
						select: {
							street: true,
							street2: true,
							city: true,
							state: true,
							postalCode: true,
							country: true,
						},
					},
				},
			})

			if (!event) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Event not found',
					path: ['eventId'],
				})
				return z.NEVER
			}

			return {
				...data,
				event,
			}
		}),
		async: true,
	})
	if (submission.status !== 'success') {
		return json(submission, {
			status: 400,
			headers: await createToastHeaders({
				title: 'Error',
				description: 'There was an error sending the email',
				status: 'error',
			}),
		})
	}

	const {html, subject, previewText, event} = submission.value
	const [firstName, lastName] = user.name.split(' ')

	const renderedHtml = Mustache.render(html, {
		firstName,
		lastName,
		eventName: event.title,
		eventDescription: event.description,
		eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
		eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
		eventStartTime: getTime(event.startDate),
		eventEndTime: getTime(event.endDate),
		eventLocation: event.address ? formatAddress(event.address) : 'TBD',
		eventLink: `${getDomainUrl(request)}/events/p/${event.id}`,
	})
	console.log(submission.value)

	await sendEmail({
		to: {
			name: user.name,
			address: connection.emailAccount.email,
		},
		from: {
			name: user.name,
			address: connection.emailAccount.email,
		},
		subject,
		html: renderedHtml,
		text: convert(renderedHtml),
		previewText,
		accountId: connection.emailAccount.accountId,
	})
	return json({status: 'success'} as const, {
		headers: await createToastHeaders({
			title: 'Email sent',
			description: 'The email was sent successfully',
			status: 'success',
		}),
	})
})
