import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'

import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/$id.startEnd'

export async function action({request, params}: Route.ActionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	await validatePostRequest(request)

	const {id: sessionId} = params

	invariantResponse(sessionId, 'Session ID is required', {status: 400})

	const session = await prisma.workshopSession.findUnique({
		where: {
			id: sessionId,
			workshop: {event: {clientId}},
		},
		select: {
			startedAt: true,
			endedAt: true,
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	const sessionNotStarted = session.startedAt === null
	const sessionInProgress =
		session.startedAt !== null && session.endedAt === null

	try {
		if (sessionNotStarted) {
			await prisma.workshopSession.update({
				where: {id: sessionId},
				data: {
					startedAt: new Date(),
				},
			})
		} else if (sessionInProgress) {
			await prisma.workshopSession.update({
				where: {id: sessionId},
				data: {
					endedAt: new Date(),
				},
			})
		} else {
			throw new Error('Session has already ended')
		}
	} catch (err) {
		return data(
			{
				status: 'error',
				result: 'Error updating session',
			},
			{
				headers: await createToastHeaders({
					status: 'error',
					description: `Error updating session`,
				}),
			},
		)
	}

	return data(
		{
			status: 'success',
			result: `Session ${sessionNotStarted ? 'started' : 'ended'}`,
		},
		{
			headers: await createToastHeaders({
				status: 'success',
				description: `Session ${sessionNotStarted ? 'started' : 'ended'}`,
			}),
		},
	)
}
