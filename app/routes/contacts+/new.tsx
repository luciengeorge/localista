import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {ContactForm, action} from './__contact_form'

export {action}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return json({})
}

export default function NewContact() {
	return <ContactForm />
}
