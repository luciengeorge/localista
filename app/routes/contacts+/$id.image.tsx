import {invariantResponse} from '@epic-web/invariant'
import {
	unstable_data as data,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export const loader = defineLoader(async ({request, params}) => {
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
		return data({url: contact.image.variants[0].url})
	}

	return data({url: null})
})
