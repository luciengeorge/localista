import {invariantResponse} from '@epic-web/invariant'
import {UserEdit01Icon} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useCallback, useEffect, useState} from 'react'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getReferrerRoute} from '~/utils/misc'
import {ContactForm, action} from '../__contact_form'

export {action}

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta && !['og:title', 'og:url'].includes(meta.name as string),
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
			content: `https://app.localista.ai/contacts/${data?.contact.id}/edit`,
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
	}, [])

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90%] overflow-scroll max-w-4xl" center>
				<div className="flex items-start w-full">
					<div className="mt-3 sm:mt-0 text-left w-full">
						<div className="sm:flex sm:items-center">
							<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
								<UserEdit01Icon
									className="size-6 text-primary-600"
									aria-hidden="true"
								/>
							</div>
							<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
								<DialogHeader>
									<DialogTitle>
										Edit {contact.firstName}
										{contact.firstName[contact.firstName.length - 1] === 's'
											? "'"
											: "s'"}{' '}
										info
									</DialogTitle>
								</DialogHeader>
							</div>
						</div>

						<div className="mt-2">
							<ContactForm referrer={referrer} contact={contact} />
						</div>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	)
}
