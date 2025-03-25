import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {parseAsInteger, useQueryState} from 'nuqs'
import {Error} from '~/components/error'
import {serialize} from '~/routes/contacts'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'

export const ROUTE_ID = 'routes/contacts+/$id+/route'
export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: (data: LoaderReturnType) =>
		data?.contact ? `${data.contact.firstName} ${data.contact.lastName}` : '',
}

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Contact | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Contact | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/contacts/${data?.contact.id}`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const contactId = params.id
	invariantResponse(contactId, 'Contact ID is required', {status: 400})
	const contact = await prisma.contact.findUnique({
		where: {id: contactId},
		omit: {createdAt: true, updatedAt: true},
		include: {
			owner: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
				},
			},
			company: {
				select: {
					id: true,
					name: true,
				},
			},
			contactCustomFields: {
				select: {
					id: true,
					customFieldId: true,
					data: true,
					contactId: true,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			contactTags: {
				select: {
					id: true,
					tag: {
						select: {
							name: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(contact, 'Contact not found', {status: 404})

	const customFields = await prisma.customField.findMany({
		where: {
			clientId: client.id,
		},
		select: {
			id: true,
			name: true,
			label: true,
			datatype: true,
			defaultData: true,
		},
	})
	return {contact, customFields}
}

export default function ContactID() {
	return <Outlet />
}

export function ErrorBoundary() {
	const [query] = useQueryState('q')
	const [page] = useQueryState('page', parseAsInteger.withDefault(1))
	return (
		<Error statusCode={404}>
			<Error.Title>Contact not found</Error.Title>
			<Error.Message>
				The contact you're looking for doesn't exist
			</Error.Message>
			<Error.CTA to={`/contacts${serialize({q: query, page})}`}>
				Go back to contacts
			</Error.CTA>
		</Error>
	)
}
