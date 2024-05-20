import {prisma} from '../db.server.ts'
import {AccountsPayloadSchema, ErrorSchema} from './schema.server.ts'

export const API_VERSION = '60.0'
const PROVIDER_NAME = 'salesforce'
const MAX_RETRY_COUNT = 3

export class SalesforceApi {
	private clientId: string

	constructor(clientId: string) {
		this.clientId = clientId
	}

	async accounts() {
		let retry = 0
		const connection = await prisma.connection.findUnique({
			where: {
				clientId_providerName: {
					clientId: this.clientId,
					providerName: PROVIDER_NAME,
				},
			},
			select: {accessToken: true},
		})
		const url = await prisma.url.findUnique({
			where: {
				clientId_name: {clientId: this.clientId, name: 'query'},
			},
			select: {value: true},
		})
		if (!connection?.accessToken || !url?.value) {
			throw new Error('Connection not found')
		}

		const sobjectsUrl = `${url.value.replace('{version}', API_VERSION)}?q=SELECT+FIELDS(ALL)+FROM+Account+LIMIT+200`

		const response = await fetch(sobjectsUrl, {
			headers: {
				Authorization: `Bearer ${connection.accessToken}`,
			},
		})
		if (response.status === 401 && ++retry <= MAX_RETRY_COUNT) {
			await this.refreshToken()
			await this.accounts()
		}
		const data = await response.json()
		console.log(data)
		const result = await AccountsPayloadSchema.safeParseAsync(data)
		if (!result.success) {
			const error = await ErrorSchema.safeParseAsync(data)
			if (error.success) {
				throw new Error(error.data.map(e => e.message).join(', '))
			}
			throw new Error(
				"We're sorry but something went wrong while fetching your accounts. Please try again later.",
			)
		}

		return result.data.records
	}

	async refreshToken() {
		const connection = await prisma.connection.findUnique({
			where: {
				clientId_providerName: {
					clientId: this.clientId,
					providerName: PROVIDER_NAME,
				},
			},
			select: {refreshToken: true, id: true},
		})
		if (!connection?.refreshToken) {
			throw new Error('Refresh token not found')
		}
		const response = await fetch(
			`https://login.salesforce.com/services/oauth2/token?grant_type=refresh_token&client_id=${process.env.SALESFORCE_CLIENT_ID}&client_secret=${process.env.SALESFORCE_CLIENT_SECRET}&refresh_token=${connection.refreshToken}`,
			{
				method: 'POST',
			},
		)

		const data = await response.json()
		await prisma.connection.update({
			where: {
				id: connection.id,
			},
			data: {
				accessToken: data.access_token,
			},
		})
	}
}
