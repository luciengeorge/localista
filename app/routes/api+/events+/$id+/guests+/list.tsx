import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import type {Route} from './+types/list'

export async function loader({request, params}: Route.LoaderArgs) {
	try {
		await requireUser(request)
		const eventId = params.id
		invariantResponse(eventId, 'eventId is required', {status: 400})

		const list = await prisma.guest.findMany({
			where: {
				eventId,
			},
			select: {
				reviewStatus: true,
				contact: {
					select: {
						firstName: true,
						lastName: true,
						crmId: true,
					},
				},
			},
		})

		return {status: 'success', list} as const
	} catch (error: Error | Response | unknown) {
		if (error instanceof Response) {
			return data({status: 'error', message: error.statusText} as const, {
				status: error.status,
			})
		}

		if (error instanceof Error) {
			return data(
				{
					status: 'error',
					message:
						process.env.NODE_ENV === 'development'
							? error.message
							: 'Server error',
				} as const,
				{status: 500},
			)
		}

		setAppsignalError(error)
		return data({status: 'error', message: 'Server error'} as const, {
			status: 500,
		})
	}
}
