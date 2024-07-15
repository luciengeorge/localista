import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {useRouteData} from '~/hooks/use_route_data'
import {requireUser} from '~/utils/auth.server'
import {type AwaitedLoaderReturnType} from '.'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return json({})
}

export default function EventTarget() {
	const data = useRouteData<AwaitedLoaderReturnType>('routes/events+/$id')
	const event = data?.event

	if (!event) return null

	return (
		<div>
			<h2 className="heading">{event.title}</h2>
		</div>
	)
}
