import {EmailAccountState} from '@prisma/client'
import {type z} from 'zod'
import {sendAppsignalError} from '../../analytics/appsignal.server'
import {
	AuthenticationFormLinkSchema,
	DeleteAccountSchema,
	type EmailParticipantSchema,
	FullAccountInfoSchema,
	MessageDetailsSchema,
	MessageSearchSchema,
	SendEmailSchema,
} from './schemas'
const BASE_URL =
	process.env.NODE_ENV === 'production'
		? 'https://email.localista.ai'
		: 'http://localhost:3001'
const REDIRECT_URL =
	process.env.NODE_ENV === 'production'
		? `https://app.localista.ai/auth/email/callback`
		: 'http://localhost:3000/auth/email/callback'

export async function generateAuthenticationLink({
	accountId,
}: {
	accountId?: string
} = {}) {
	try {
		const response = await fetch(`${BASE_URL}/v1/authentication/form`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: JSON.stringify({
				redirectUrl: REDIRECT_URL,
				account: accountId || null,
			}),
		})

		if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)

		const data = await response.json()
		const result = AuthenticationFormLinkSchema.safeParse(data)

		if (!result.success) throw new Error(JSON.stringify(result.error))

		return result.data
	} catch (error) {
		sendAppsignalError(error)
		return {url: null}
	}
}

export async function fetchAccount(accountId: string) {
	try {
		const response = await fetch(`${BASE_URL}/v1/account/${accountId}`, {
			headers: {
				Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
		})
		const data = await response.json()
		const result = FullAccountInfoSchema.safeParse(data)
		if (!result.success) throw new Error(JSON.stringify(result.error))

		return result.data
	} catch (error) {
		sendAppsignalError(error)
		return null
	}
}

export async function isAccountValid(accountId: string | undefined) {
	if (!accountId) return false

	const account = await fetchAccount(accountId)
	if (!account) return false
	if (
		account.state === EmailAccountState.authenticationError ||
		account.state === EmailAccountState.connectError ||
		account.state === EmailAccountState.disconnected ||
		account.state === EmailAccountState.unset
	)
		return false
	// if (
	// 	(account.type === EmailAccountType.gmail ||
	// 		account.type === EmailAccountType.outlook) &&
	// 	account.oauth2?.expires &&
	// 	isBefore(new Date(account.oauth2.expires), new Date())
	// )
	// 	return false
	// if (
	// 	(account.type === EmailAccountType.gmail ||
	// 		account.type === EmailAccountType.outlook) &&
	// 	account.oauth2?.userFlag
	// )
	// 	return false
	// if (account.lastError) return false
	return true
}

export async function sendEmail({
	accountId,
	from,
	to,
	subject,
	text,
	html,
	previewText,
	attachments,
	headers,
}: {
	accountId: string
	from: z.infer<typeof EmailParticipantSchema>
	to: z.infer<typeof EmailParticipantSchema>
	subject?: string
	text: string
	html: string
	previewText?: string
	attachments?: {
		filename?: string
		content: string
		contentType?: string
		contentDisposition?: 'attachment' | 'inline'
		cid?: string
		encoding?: 'base64'
		reference?: boolean
	}[]
	headers?: Record<string, string>
}) {
	try {
		const hasCalendarAttachment = attachments?.some(att =>
			att.contentType?.includes('text/calendar'),
		)

		const emailHeaders = {
			'X-Auto-Response-Suppress': 'OOF',
			...headers,
			...(hasCalendarAttachment
				? {
						'Content-Type': 'multipart/mixed; boundary="----=_Part_0"',
						'Content-Class': 'urn:content-classes:calendarmessage',
						'X-MS-Exchange-CalendarItemType': 'IPM.Schedule.Meeting.Request',
						'X-Microsoft-CDO-TotalWork': '0',
						'X-Microsoft-CDO-BusyStatus': 'BUSY',
						'X-Microsoft-CDO-Importance': '1',
						'X-Microsoft-CDO-InstType': '0',
						'X-Microsoft-Disallow-Counter': 'TRUE',
					}
				: {}),
		}

		const response = await fetch(`${BASE_URL}/v1/account/${accountId}/submit`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: JSON.stringify({
				from,
				to: [to],
				subject,
				text,
				html,
				previewText,
				trackOpens: true,
				trackClicks: true,
				attachments: attachments?.map(att => ({
					...att,
					contentType: att.contentType?.includes('text/calendar')
						? 'text/calendar; method=REQUEST; charset=UTF-8'
						: att.contentType,
				})),
				headers: emailHeaders,
			}),
		})

		const data = await response.json()
		const result = SendEmailSchema.parse(data)

		return result
	} catch (error) {
		console.error({error})
		sendAppsignalError(error)
		return {
			error: 'Something went wrong',
			message: 'Failed to send email',
			statusCode: 500,
		} as const
	}
}

export async function deleteAccount(providerId: string) {
	try {
		const response = await fetch(`${BASE_URL}/v1/account/${providerId}`, {
			method: 'DELETE',
			headers: {
				Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
		})
		const data = await response.json()
		const result = DeleteAccountSchema.safeParse(data)
		if (!result.success) throw new Error(JSON.stringify(result.error))
		return result.data
	} catch (error) {
		sendAppsignalError(error)
		return {account: providerId, deleted: false}
	}
}

export async function searchMessages({
	accountId,
	messageId,
}: {
	accountId: string
	messageId: string
}) {
	try {
		const searchParams = new URLSearchParams({
			path: '\\All',
		})

		const response = await fetch(
			`${BASE_URL}/v1/account/${accountId}/search?${searchParams.toString()}`,
			{
				method: 'POST',
				headers: {
					Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
					'Content-Type': 'application/json',
					Accept: 'application/json',
				},
				body: JSON.stringify({
					search: {
						header: {
							'Message-ID': messageId,
						},
					},
				}),
			},
		)
		if (!response.ok) throw new Error(JSON.stringify(response))

		const data = await response.json()
		const parsedData = MessageSearchSchema.parse(data)
		return parsedData
	} catch (error) {
		console.error('email_engine searchMessages() error:', error)
		sendAppsignalError(error)
		return {messages: [], total: 0, page: 0, pages: 0}
	}
}

export async function getEmailInfo({
	messageId,
	accountId,
}: {
	messageId: string
	accountId: string
}) {
	try {
		const response = await fetch(
			`${BASE_URL}/v1/account/${accountId}/message/${messageId}`,
			{
				headers: {
					Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				},
			},
		)
		if (!response.ok) throw new Error(JSON.stringify(response))

		const data = await response.json()
		const parsedData = MessageDetailsSchema.safeParse(data)
		if (!parsedData.success) {
			return null
		}
		return parsedData.data
	} catch (error) {
		console.error('email_engine searchMessages() error:', error)
		sendAppsignalError(error)
		return null
	}
}
