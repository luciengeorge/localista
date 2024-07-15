import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)

	const id = params.id
	invariantResponse(id, 'id is required', {status: 400})

	const contact = await prisma.contact.findUnique({
		where: {id},
		select: {
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
		},
	})

	if (contact?.image?.variants[0]?.url) {
		return json({url: contact.image.variants[0].url})
	}

	return json({url: null})
}
