import {parseWithZod} from '@conform-to/zod'
import {Maily} from '@maily-to/render'
import {camelCase} from 'change-case'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {type ReactElement} from 'react'
import {data} from 'react-router'
import {z} from 'zod'
import {QrCode} from '~/components/emails/qr_code'
import {saveEmailToDbTask} from '~/tasks/save-email-to-db-task'
import {requireUser} from '~/utils/auth/auth.server'
import {sendEmail} from '~/utils/communication/email-engine/helpers.server'
import {validateCSRF} from '~/utils/cookies/csrf.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {parseCustomFieldData} from '~/utils/custom-field/custom_field'
import {prisma} from '~/utils/data/db.server'
import {formatAddress} from '~/utils/events/events'
import {QR_CODE_URL} from '~/utils/misc/misc'
import {getDomainUrl} from '~/utils/web-http/web'
import type {Route} from './+types/test'

const SendEmailSchema = z.object({
	json: z.string(),
	subject: z.string().optional(),
	previewText: z.string().optional(),
	emailAccountId: z.string(),
	eventId: z.string(),
})

export async function action({request}: Route.ActionArgs) {
	const {
		user,
		client: {id: clientId},
	} = await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	const client = await prisma.client.findUnique({
		where: {
			id: clientId,
		},
		select: {
			id: true,
			defaultEmailAccount: {
				select: {
					id: true,
					accountId: true,
					email: true,
				},
			},
			customFields: {
				select: {
					id: true,
					name: true,
					datatype: true,
					defaultData: true,
				},
			},
		},
	})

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
					timezone: true,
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
					image: {
						select: {
							variants: {
								select: {url: true},
								take: 1,
							},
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
		return data({status: 'error', result: submission} as const, {
			status: 400,
			headers: await createToastHeaders({
				title: 'Error',
				description: 'There was an error sending the email',
				status: 'error',
			}),
		})
	}

	const {emailAccountId, json, subject, previewText, event} = submission.value

	const emailAccount = await prisma.emailAccount.findUnique({
		where: {
			id: emailAccountId,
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

	const maily = new Maily(JSON.parse(json || '{}'))
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const imageUrl = event.image?.variants[0]?.url
	const variables: {[key: string]: string | ReactElement} = {
		firstName: user.firstName,
		lastName: user.lastName,
		eventName: event.title,
		qrCode: <QrCode qrCodeUrl={QR_CODE_URL} />,
		eventDescription: convert(event.description || ''),
		eventStartDate: format(startDate, 'EEEE, MMMM d, yyyy'),
		eventEndDate: format(endDate, 'EEEE, MMMM d, yyyy'),
		eventStartTime: format(startDate, 'hh:mm aaa'),
		eventEndTime: format(endDate, 'hh:mm aaa'),
		eventLocation: event.address ? formatAddress(event.address) : 'TBD',
		eventLink: `${getDomainUrl(request)}/events/p/${event.id}`,
		...(imageUrl ? {eventImage: imageUrl} : {}),
	}
	for (const customField of client?.customFields ?? []) {
		variables[camelCase(customField.name)] =
			parseCustomFieldData(customField)?.value?.toString() ??
			`[${camelCase(customField.name)}]`
	}
	// @ts-expect-error - variables is a Record<string, string | ReactElement>
	maily.setVariableValues(variables)
	const renderedHtml = await maily.render()
	const renderedText = await maily.render({plainText: true})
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
		text: renderedText,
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
