import {json, type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'

export const meta: MetaFunction = () => {
	return [
		{title: 'New Remix App'},
		{name: 'description', content: 'Welcome to Remix!'},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)

	return json({client})
}

export default function Index() {
	const {client} = useLoaderData<typeof loader>()
	return (
		<div className="flex flex-col min-h-screen items-center justify-center">
			<h1>{client.name}</h1>
		</div>
	)
}
