import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {AbortTaskRunError, schemaTask} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {HUBSPOT_PROVIDER_NAME} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {prisma} from '~/utils/data/db.server'
import {oauthConnectionState} from '~/utils/oauth_connection.server'
import {unified} from '~/utils/providers/unified.server'

export const fetchCrmUserId = schemaTask({
	id: 'fetch-crm-user-id',
	schema: z.object({
		clientId: z.string(),
		userId: z.string(),
	}),
	queue: {
		concurrencyLimit: 1,
	},
	retry: {
		maxAttempts: 3,
	},
	maxDuration: 20,
	init: async ({clientId, userId}) => {
		try {
			const oauthState = await oauthConnectionState(clientId)

			if (oauthState.status === 'error')
				throw new Error('Oauth connection error')

			const localistaUser = await prisma.user.findUniqueOrThrow({
				where: {
					id: userId,
				},
				select: {
					hubspotUserId: true,
					firstName: true,
					lastName: true,
					email: true,
				},
			})

			if (oauthState.connection.providerName === HUBSPOT_PROVIDER_NAME) {
				if (localistaUser.hubspotUserId)
					throw new Error('User CRM id already found')
			}

			return {
				status: 'success',
				connection: oauthState.connection,
				localistaUser,
			}
		} catch (error: Error | unknown) {
			if (
				error instanceof Error ||
				error instanceof PrismaClientKnownRequestError
			) {
				return {status: 'error', message: error.message}
			}

			return {status: 'error'}
		}
	},
	run: async ({}, {init}) => {
		if (init?.status === 'error')
			throw new AbortTaskRunError(
				init?.message ? init.message : 'run abort error',
			)
		if (!init?.connection)
			throw new AbortTaskRunError('No connection found on run hook')

		const unifiedQueryParams = {
			limit: 50,
			offset: 0,
			connectionId: init?.connection?.providerId,
			...(init?.localistaUser?.email && {query: init.localistaUser.email}),
		}
		const employees = await unified.hris.listHrisEmployees(unifiedQueryParams)

		let lastResultLength = employees.length
		let page = 1

		while (lastResultLength >= unifiedQueryParams.limit) {
			const employeesBatch = await unified.hris.listHrisEmployees({
				...unifiedQueryParams,
				offset: unifiedQueryParams.limit * page,
			})

			employees.push(...employeesBatch)

			lastResultLength = employeesBatch.length
			page += 1
		}

		const contact = employees.find(employee => {
			if (employee.employmentStatus === 'INACTIVE') return false
			if (!init?.localistaUser?.email) return false
			return employee.emails?.find(
				mail =>
					mail.email.trim().toLowerCase() ===
					init.localistaUser.email.trim().toLowerCase(),
			)
		})

		return {contact}
	},
	onSuccess: async ({userId}, output, {init}) => {
		try {
			if (!output.contact) return

			await prisma.user.update({
				where: {
					id: userId,
				},
				data: {
					[`${init?.connection?.providerName.toLowerCase()}UserId`]:
						output.contact.id,
				},
			})
		} catch (error) {
			sendAppsignalError(error)
		}
	},
	onFailure: async ({}, error) => {
		if (error instanceof AbortTaskRunError) return
		sendAppsignalError(error)
	},
})
