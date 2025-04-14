import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {useEffect} from 'react'
import {Button} from '~/components/ui/button'
import {
	logEventPageClick,
	logEventPageLeave,
} from '~/utils/analytics/openpanel/openpanel-events.client'
import {getEventEvents} from '~/utils/analytics/openpanel/openpanel-export.server'
import {requireUser} from '~/utils/auth/auth.server'

export async function loader({request}: LoaderFunctionArgs) {
	const {
		user: {admin},
	} = await requireUser(request)
	invariantResponse(admin, 'You must be an admin to access this route', {
		status: 401,
	})
	const data = await getEventEvents('testEventId', ['click', 'leave'])
	return {data}
}

// ? This is a dev route to test the OpenPanel integration
export default function OpenPanel() {
	const {data} = useLoaderData<typeof loader>()
	console.log('Fetched data:', data)

	useEffect(() => {
		window.addEventListener('beforeunload', () => {
			logEventPageLeave({eventId: 'testEventId'})
		})
	}, [])

	return (
		<div>
			<h1>OpenPanel Test</h1>
			<Button
				type="button"
				variant="primary"
				onClick={() => logEventPageClick({eventId: 'testEventId'})}
			>
				Click me
			</Button>
		</div>
	)
}
