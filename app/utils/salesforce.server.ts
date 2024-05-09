import {prisma} from './db.server'

const API_VERSION = '60.0'
const PROVIDER_NAME = 'salesforce'

export class SalesforceApi {
	private clientId: string

	constructor(clientId: string) {
		this.clientId = clientId
	}

	async accounts() {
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

		const data = await response.json()
		console.log(data)
	}
}
