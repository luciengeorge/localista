import {useRouteLoaderData} from '@remix-run/react'
import {Contact} from '~/components/contact'
import {ROUTE_ID, type LoaderReturnType} from './route'
export async function loader() {
	return {}
}

export default function ContactPDP() {
	const data = useRouteLoaderData<LoaderReturnType>(ROUTE_ID)
	const contact = data?.contact
	console.log(contact)
	if (!contact) return null

	return <Contact contact={contact} customFields={data.customFields} />
}
