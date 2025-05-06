import {Error} from '~/components/error'
import {GeneralErrorBoundary} from '~/components/general-error-boundary'

export async function loader() {
	throw new Response('Not found', {status: 404})
}

export async function action() {
	throw new Response('Not found', {status: 404})
}

export default function NotFound() {
	return <ErrorBoundary />
}

export function ErrorBoundary() {
	return (
		<GeneralErrorBoundary
			statusHandlers={{
				404: () => (
					<Error statusCode={404}>
						<Error.Title>Page not found</Error.Title>
						<Error.Message>
							The page you're looking for doesn't exist
						</Error.Message>
						<Error.CTA to="/">Go back home</Error.CTA>
					</Error>
				),
			}}
		/>
	)
}
