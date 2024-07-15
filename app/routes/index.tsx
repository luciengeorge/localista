import {json, type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {redirect, useLoaderData} from '@remix-run/react'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'

export const meta: MetaFunction = () => {
	return [
		{title: 'New Remix App'},
		{name: 'description', content: 'Welcome to Remix!'},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)
	const url = new URL(request.url)
	const path = url.pathname
	if (path !== '/contacts') {
		throw redirect('/contacts')
	}

	return json({client})
}

export default function Index() {
	const {client} = useLoaderData<typeof loader>()
	return (
		<div className="flex flex-col h-full items-center justify-center">
			<h1>{client.name}</h1>
		</div>
	)
}
