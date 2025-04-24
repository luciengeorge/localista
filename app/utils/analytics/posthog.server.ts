import {remember} from '@epic-web/remember'
import crypto from 'crypto'
import {PostHog} from 'posthog-node'

const posthogClient = remember('posthog', () => {
	const projectId = process.env.POSTHOG_PROJECT_ID
	if (!projectId) {
		throw new Error('POSTHOG_PROJECT_ID is not set')
	}
	return new PostHog(projectId, {
		host: 'https://eu.i.posthog.com',
	})
})

function getDistinctId(request: Request) {
	const cookieString = request.headers.get('Cookie') || ''
	const projectAPIKey = process.env.POSTHOG_PROJECT_ID
	const cookieName = `ph_${projectAPIKey}_posthog`
	const cookieMatch = cookieString.match(new RegExp(cookieName + '=([^;]+)'))

	if (cookieMatch) {
		const parsedValue = JSON.parse(decodeURIComponent(cookieMatch[1] ?? '{}'))
		if (parsedValue && parsedValue.distinct_id) {
			return parsedValue.distinct_id
		} else {
			return crypto.randomUUID()
		}
	} else {
		return crypto.randomUUID()
	}
}

export {getDistinctId, posthogClient}
