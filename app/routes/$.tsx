// This is called a "splat route" and as it's in the root `/app/routes/`
// directory, it's a catchall. If no other routes match, this one will and we
// can know that the user is hitting a URL that doesn't exist. By throwing a
// 404 from the loader, we can force the error boundary to render which will
// ensure the user gets the right status code and we can display a nicer error
// message for them than the Remix and/or browser default.

import {Error} from '~/components/error'
import {GeneralErrorBoundary} from '~/components/general_error_boundary'

export async function loader() {
	throw new Response('Not found', {status: 404})
}

export default function NotFound() {
	// due to the loader, this component will never be rendered, but we'll return
	// the error boundary just in case.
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
