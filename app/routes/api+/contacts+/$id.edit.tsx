import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {PROD_DOMAIN} from '~/root'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getReferrerRoute} from '~/utils/misc'
import {action} from '../../contacts+/__contact_form'

export {action}

export const handle = {
	breadcrumb: 'edit',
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
			title: 'Edit Contact | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Edit Contact | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${PROD_DOMAIN}/contacts/${data?.contact.id}/edit`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)

	const {id} = params
	invariantResponse(id, 'Contact ID is required', {status: 400})

	const contact = await prisma.contact.findUnique({
		where: {id},
		omit: {createdAt: true, updatedAt: true},
		include: {
			client: {
				select: {
					customFields: {
						select: {
							id: true,
							label: true,
							name: true,
							datatype: true,
							defaultData: true,
							contactCustomFields: {
								select: {
									id: true,
									customFieldId: true,
									data: true,
									contactId: true,
								},
								where: {contactId: id},
							},
						},
					},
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
	invariantResponse(contact, 'Not Found', {status: 404})

	const referrer = getReferrerRoute(request).includes('/edit')
		? '/contacts'
		: getReferrerRoute(request)

	return {contact, referrer}
}
