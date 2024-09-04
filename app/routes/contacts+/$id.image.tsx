import {invariantResponse} from '@epic-web/invariant'
import {unstable_data as data} from '@remix-run/react'
import {unstable_defineLoader as defineLoader} from '@vercel/remix'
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
