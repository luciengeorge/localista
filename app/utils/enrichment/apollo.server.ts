import {APOLLO_PROVIDER_NAME} from '~/components/provider_connection_form'
import {sendAppsignalError} from '../analytics/appsignal.server'
import {ApolloResponseSchema} from './schemas'

export class ApolloClient {
	async enrichContact(input: {
		firstName?: string
		lastName?: string
		companyName?: string | null
		email?: string | null
	}) {
		try {
			const queryParams = new URLSearchParams()

			queryParams.append('reveal_personal_emails', 'true')
			queryParams.append('reveal_phone_number', 'true')
			queryParams.append(
				'webhook_url',
				`https://localista.ngrok.app/api/webhooks/${APOLLO_PROVIDER_NAME}`,
			)
			if (input.firstName) queryParams.append('first_name', input.firstName)
			if (input.lastName) queryParams.append('last_name', input.lastName)
			if (input.companyName)
				queryParams.append('organization_name', input.companyName)
			if (input.email) queryParams.append('email', input.email)

			const response = await fetch(
				`https://api.apollo.io/v1/people/match?${queryParams.toString()}`,
				{
					method: 'POST',
					headers: {
						accept: 'application/json',
						'Cache-Control': 'no-cache',
						'Content-Type': 'application/json',
						'x-api-key': process.env.APOLLO_API_KEY,
					},
				},
			)

			if (!response.ok) {
				throw new Error(
					`Apollo API error: ${response.status} ${response.statusText}`,
				)
			}

			const data = await response.json()
			const result = ApolloResponseSchema.parse(data)
			return {
				firstName: result.person.first_name,
				lastName: result.person.last_name,
				email: result.person.email,
				linkedinUrl: result.person.linkedin_url,
				photoUrl: result.person.photo_url,
				companyName: result.organization?.name,
				companyRole: result.person.title,
			}
		} catch (error) {
			sendAppsignalError(error, {
				input,
			})
			console.error('Apollo enrichment error:', error)
			return null
		}
	}
}
