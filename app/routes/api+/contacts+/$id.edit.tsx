import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {getReferrerRoute} from '~/utils/web-http/web'
import {action} from '../../contacts+/__contact_form'

export {action}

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
