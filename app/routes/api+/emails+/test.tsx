import {parseWithZod} from '@conform-to/zod'
import {Maily} from '@maily-to/render'
import {type ActionFunctionArgs, data} from '@remix-run/node'
import {format} from 'date-fns'
import {convert} from 'html-to-text'
import {z} from 'zod'
import {saveEmailToDbTask} from '~/tasks/save_email_to_db_task'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/cookies/csrf.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email_engine.server'
import {formatAddress} from '~/utils/event_address'
import {getDomainUrl} from '~/utils/misc'

const SendEmailSchema = z.object({
	json: z.string(),
	subject: z.string().optional(),
	previewText: z.string().optional(),
	eventId: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	const {user} = await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	const emailAccount = await prisma.emailAccount.findUnique({
		where: {
			userId: user.id,
		},
		select: {
			id: true,
			accountId: true,
			email: true,
		},
	})
	if (!emailAccount?.accountId) {
		return data({status: 'error', message: 'No email account found'} as const, {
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
		return data(submission, {
			status: 400,
			headers: await createToastHeaders({
				title: 'Error',
				description: 'There was an error sending the email',
				status: 'error',
			}),
		})
	}

	const {json, subject, previewText, event} = submission.value
	const maily = new Maily(JSON.parse(json || '{}'))
	maily.setVariableValues({
		firstName: user.firstName,
		lastName: user.lastName,
		eventName: event.title,
		eventDescription: event.description || '',
		eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
		eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
		eventStartTime: format(event.startDate, 'hh:mm aaa'),
		eventEndTime: format(event.endDate, 'hh:mm aaa'),
		eventLocation: event.address ? formatAddress(event.address) : 'TBD',
		eventLink: `${getDomainUrl(request)}/events/p/${event.id}`,
	})
	const renderedHtml = await maily.render()
	const name = `${user.firstName} ${user.lastName}`

	const response = await sendEmail({
		to: {
			name,
			address: emailAccount.email,
		},
		from: {
			name,
			address: emailAccount.email,
		},
		subject,
		html: renderedHtml,
		text: convert(renderedHtml),
		previewText,
		accountId: emailAccount.accountId,
	})
	if ('error' in response) {
		return data({status: 'error', message: response.message} as const, {
			status: response.statusCode,
			headers: await createToastHeaders({
				status: 'error',
				title: response.error,
				description:
					response.statusCode === 404
						? 'Please check that your account is properly connected'
						: response.message,
			}),
		})
	}
	void saveEmailToDbTask.trigger({
		messageId: response.messageId,
		accountId: emailAccount.accountId,
		userId: user.id,
		test: true,
	})

	return data({status: 'success'} as const, {
		headers: await createToastHeaders({
			title: 'Email sent',
			description: 'The email was sent successfully',
			status: 'success',
		}),
	})
}
