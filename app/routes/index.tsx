import {json, type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'

export const meta: MetaFunction = () => {
	return [
		{title: 'New Remix App'},
		{name: 'description', content: 'Welcome to Remix!'},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return json({})
}

export default function Index() {
	return (
		<div className="flex flex-col min-h-screen items-center justify-center">
			<h1>Localista</h1>
		</div>
	)
}
