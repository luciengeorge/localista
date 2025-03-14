import {sendAppsignalError} from '../analytics/appsignal.server'
import {CoreSignalResponseSchema} from './schemas'

export class CoresignalClient {
	async enrichContact(shorthand: string) {
		try {
			const response = await fetch(
				`https://api.coresignal.com/cdapi/v1/professional_network/employee/collect/${shorthand}`,
				{
					method: 'GET',
					headers: {
						'Content-Type': 'application/json',
						Authorization: `Bearer ${process.env.CORESIGNAL_API_KEY}`,
					},
				},
			)
			if (!response.ok) {
				throw new Error('Failed to fetch data from Coresignal')
			}

			const data = await response.json()
			return CoreSignalResponseSchema.parse(data)
		} catch (error) {
			sendAppsignalError(error, {
				input: {shorthand},
				method: 'enrichContact',
			})
			return null
		}
	}
}
