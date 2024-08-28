// import jsforce, {
// 	type Connection as JsforceConnection,
// 	type TokenResponse,
// } from 'jsforce'
// import {type z} from 'zod'
// import {prisma} from '../db.server.ts'
// import {isNotEmpty} from '../misc'
// import {CALLBACK_URL} from '../providers/salesforce.server.ts'
// import {type AccountSchema, type ContactSchema} from './schema.server.ts'
// import {type SalesforcePartialConnection} from './utils.server.ts'

// const API_VERSION = '60.0'

// export class SalesforceApi {
// 	private connection: SalesforcePartialConnection
// 	private jsforceConnection: JsforceConnection

// 	constructor({connection}: {connection: SalesforcePartialConnection}) {
// 		this.connection = connection
// 		this.jsforceConnection = this.setupJsforceConnection()
// 	}

// 	async getAccounts() {
// 		const records = []
// 		let page = 0
// 		const limit = 10
// 		let response

// 		do {
// 			response = await this.jsforceConnection.query<
// 				z.infer<typeof AccountSchema>
// 			>(`SELECT FIELDS(ALL) FROM Account LIMIT ${limit} OFFSET ${page * limit}`)
// 			records.push(...response.records)
// 			page++
// 		} while (isNotEmpty(response.records))

// 		return response.records
// 	}

// 	async describeObject(object: string) {
// 		const meta = await this.jsforceConnection.sobject(object).describe()
// 		return meta
// 	}

// 	async getContacts() {
// 		const records = []
// 		let page = 0
// 		const limit = 10
// 		let response

// 		do {
// 			response = await this.jsforceConnection.query<
// 				z.infer<typeof ContactSchema>
// 			>(`SELECT FIELDS(ALL) FROM Contact LIMIT ${limit} OFFSET ${page * limit}`)
// 			records.push(...response.records)
// 			page++
// 		} while (isNotEmpty(response.records))

// 		return records
// 	}

// 	async refreshAccessToken() {
// 		if (!this.connection.refreshToken) {
// 			throw new Error('Refresh token not found')
// 		}

// 		const response = await this.jsforceConnection.oauth2.refreshToken(
// 			this.connection.refreshToken,
// 		)

// 		await prisma.connection.update({
// 			where: {
// 				id: this.connection.id,
// 			},
// 			data: {
// 				accessToken: response.access_token,
// 			},
// 		})
// 	}

// 	private setupJsforceConnection() {
// 		const conn = new jsforce.Connection({
// 			oauth2: {
// 				clientId: process.env.SALESFORCE_CLIENT_ID,
// 				clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
// 				redirectUri: CALLBACK_URL,
// 			},
// 			instanceUrl: this.connection.instanceUrl,
// 			accessToken: this.connection.accessToken,
// 			refreshToken: this.connection.refreshToken || undefined,
// 			version: API_VERSION,
// 		})

// 		conn.on('refresh', async (accessToken: string, _res: TokenResponse) => {
// 			await prisma.connection.update({
// 				where: {
// 					id: this.connection.id,
// 				},
// 				data: {
// 					accessToken,
// 				},
// 			})
// 		})

// 		return conn
// 	}
// }
