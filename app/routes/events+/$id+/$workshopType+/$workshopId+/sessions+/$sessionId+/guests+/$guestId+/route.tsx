import {Outlet, useParams} from '@remix-run/react'
import {Error} from '~/components/error'

export async function loader() {
	return {}
}

export default function SessionGuest() {
	return <Outlet />
}

export function ErrorBoundary() {
	const {id, workshopId, sessionId} = useParams()
	return (
		<Error statusCode={404}>
			<Error.Title>Guest not found</Error.Title>
			<Error.Message>The guest you're looking for doesn't exist</Error.Message>
			<Error.CTA
				to={`/events/${id}/workshops/${workshopId}/sessions/${sessionId}`}
			>
				Go back to the session
			</Error.CTA>
		</Error>
	)
}
