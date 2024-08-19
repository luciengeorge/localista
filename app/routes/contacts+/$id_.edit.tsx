import {invariantResponse} from '@epic-web/invariant'
import {
	unstable_data as data,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useCallback, useEffect, useState} from 'react'
import {Dialog, DialogContent} from '~/components/ui/dialog'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getReferrerRoute} from '~/utils/misc'
import {ContactForm, action} from './__contact_form'

export {action}

export const loader = defineLoader(async ({request, params}) => {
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
	return data({contact, referrer})
})

export default function EditContact() {
	const {contact, referrer} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const onOpenChange = useCallback(
		(value: boolean) => {
			setOpen(value)
			if (!value) {
				setTimeout(() => navigate(referrer), 200)
			}
		},
		[navigate, referrer],
	)

	useEffect(() => {
		setOpen(true)
	}, [contact])

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90%] overflow-scroll max-w-4xl">
				<ContactForm contact={contact} referrer={referrer} />
			</DialogContent>
		</Dialog>
	)
}
