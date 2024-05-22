import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireClient(request)
	await requireUser(request)

	return json({})
}

export async function action({request}: ActionFunctionArgs) {
	await requireClient(request)
	await requireUser(request)

	return json({}, {status: 201})
}

export default function NewCustomer() {
	return null
}
