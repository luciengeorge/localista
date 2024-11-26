import { type ActionFunctionArgs, redirect } from 'react-router';
import {logout} from '~/utils/auth.server.ts'
import {validatePostRequest} from '~/utils/forms.server'

export async function loader() {
	return redirect('/login')
}

export async function action({request}: ActionFunctionArgs) {
	await validatePostRequest(request)

	throw await logout({request})
}
