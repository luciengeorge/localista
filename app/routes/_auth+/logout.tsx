import {type ActionFunctionArgs, redirect} from '@remix-run/node'
import {logout} from '~/utils/auth/auth.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export async function loader() {
	return redirect('/login')
}

export async function action({request}: ActionFunctionArgs) {
	await validatePostRequest(request)

	throw await logout({request})
}
