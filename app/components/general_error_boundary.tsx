import {isRouteErrorResponse, useParams, useRouteError} from '@remix-run/react'
import {type ErrorResponse} from '@remix-run/router'
import {captureError} from '~/utils/appsignal.client'
import {getErrorMessage} from '~/utils/misc'

type StatusHandler = (info: {
	error: ErrorResponse
	params: Record<string, string | undefined>
}) => JSX.Element | null

export function GeneralErrorBoundary({
	defaultStatusHandler = ({error}) => (
		<p>
			{error.status} {error.data}
		</p>
	),
	statusHandlers,
	unexpectedErrorHandler = error => <p>{getErrorMessage(error)}</p>,
}: {
	defaultStatusHandler?: StatusHandler
	statusHandlers?: Record<number, StatusHandler>
	unexpectedErrorHandler?: (error: unknown) => JSX.Element | null
}) {
	const error = useRouteError()
	console.log(error)
	const params = useParams()

	captureError(error)

	if (
		typeof document !== 'undefined' &&
		process.env.NODE_ENV === 'development'
	) {
		console.error(error)
	}

	return isRouteErrorResponse(error)
		? (statusHandlers?.[error.status] ?? defaultStatusHandler)({
				error,
				params,
			})
		: unexpectedErrorHandler(error)
}
