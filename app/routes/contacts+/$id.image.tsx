import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {imageValid} from '~/utils/image.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)

	const id = params.id
	invariantResponse(id, 'id is required', {status: 400})

	const contact = await prisma.contact.findUnique({
		where: {id},
		select: {
			photoUrl: true,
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

	invariantResponse(contact, 'contact not found', {status: 404})

	if (contact.image?.variants[0]?.url) {
		return json({url: contact.image.variants[0].url})
	} else if (contact.photoUrl) {
		const isImageValid = await imageValid(contact.photoUrl)
		return json({
			url: isImageValid ? contact.photoUrl : null,
		})
	}

	return json({url: null})
}
