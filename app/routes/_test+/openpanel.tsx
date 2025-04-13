import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {useEffect} from 'react'
import {Button} from '~/components/ui/button'
import {
	logEventPageClick,
	logEventPageLeave,
} from '~/utils/analytics/openpanel/openpanel-events.client'
import {getEventEvents} from '~/utils/analytics/openpanel/openpanel-export.server'

export async function loader({request}: LoaderFunctionArgs) {
	const data = await getEventEvents('testEventId', ['click', 'leave'])
	return {data}
}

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
