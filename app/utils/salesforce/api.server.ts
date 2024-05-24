import {type Connection} from '@prisma/client'
import jsforce, {
	type Connection as JsforceConnection,
	type TokenResponse,
} from 'jsforce'
import {prisma} from '../db.server.ts'
import {CALLBACK_URL} from '../providers/salesforce.server.ts'
import {AccountsPayloadSchema, ErrorSchema} from './schema.server.ts'

export const API_VERSION = '60.0'
const MAX_RETRY_COUNT = 3

export class SalesforceApi {
	private clientId: string
	private connection: Connection
	private jsforceConnection: JsforceConnection

	constructor({
		clientId,
		connection,
	}: {
		clientId: string
		connection: Connection
	}) {
		this.clientId = clientId
		this.connection = connection
		this.jsforceConnection = this.setupJsforceConnection()
	}

	async accounts() {
		let retry = 0
		const url = await prisma.url.findUnique({
			where: {
				clientId_name: {clientId: this.clientId, name: 'query'},
			},
			select: {value: true},
		})
		if (!url?.value) {
			throw new Error('Connection not found')
		}

		const sobjectsUrl = `${url.value.replace('{version}', API_VERSION)}?q=SELECT+FIELDS(ALL)+FROM+Account+LIMIT+200`

		const response = await fetch(sobjectsUrl, {
			headers: {
				Authorization: `Bearer ${this.connection.accessToken}`,
			},
		})
		if (response.status === 401 && ++retry <= MAX_RETRY_COUNT) {
			await this.refreshAccessToken()
			await this.accounts()
		}
		const data = await response.json()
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

	async describeObject(object: string) {
		const meta = await this.jsforceConnection.sobject(object).describe()
		console.log(meta)
	}

	async refreshAccessToken() {
		if (!this.connection.refreshToken) {
			throw new Error('Refresh token not found')
		}

		const response = await this.jsforceConnection.oauth2.refreshToken(
			this.connection.refreshToken,
		)

		await prisma.connection.update({
			where: {
				accessToken: this.connection.accessToken,
			},
			data: {
				accessToken: response.access_token,
			},
		})
	}

	private setupJsforceConnection() {
		const conn = new jsforce.Connection({
			oauth2: {
				clientId: process.env.SALESFORCE_CLIENT_ID,
				clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
				redirectUri: CALLBACK_URL,
			},
			instanceUrl: this.connection.instanceUrl,
			accessToken: this.connection.accessToken,
			refreshToken: this.connection.refreshToken || undefined,
		})

		conn.on('refresh', async (accessToken: string, _res: TokenResponse) => {
			await prisma.connection.update({
				where: {
					id: this.connection.id,
				},
				data: {
					accessToken,
				},
			})
		})

		return conn
	}
}
