import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {Contact} from '~/components/contact'
import {ContactAvatar} from '~/components/contact_avatar'
import {Error} from '~/components/error'
import {buttonVariants} from '~/components/ui/button'
import Link from '~/components/ui/link'
import {SheetHeader, SheetTitle} from '~/components/ui/sheet'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {cn} from '~/utils/misc'
import {serialize} from '../contacts'
import {ContactForm} from './__contact_form'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const contactId = params.id
	invariantResponse(contactId, 'Contact ID is required', {status: 400})
	const contact = await prisma.contact.findUnique({
		where: {id: contactId},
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
								where: {contactId},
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
	invariantResponse(contact, 'Contact not found', {status: 404})

	return {contact}
}

export default function ContactPDP() {
	const {contact} = useLoaderData<typeof loader>()
	const [edit] = useQueryState('edit', parseAsBoolean.withDefault(false))

	if (edit) {
		return (
			<>
				<SheetHeader>
					<div className="flex items-center justify-between gap-3">
						<div className="flex items-center gap-3">
							<ContactAvatar
								contact={contact}
								className={cn('font-semibold text-secondary size-20')}
							/>
							<div className="flex flex-col">
								<SheetTitle
									id="slide-over-heading"
									className="text-xl font-bold text-gray-900 sm:text-2xl"
								>
									{capitalCase(
										`${contact.firstName} ${contact.lastName || ''}`,
									).trim()}
								</SheetTitle>
								<Link
									to={`mailto:${contact.email}`}
									className="text-sm text-gray-500"
								>
									{contact.email}
								</Link>
							</div>
						</div>
						<Link
							to={`/contacts/${contact.id}`}
							prefetch="intent"
							preventScrollReset
							className={buttonVariants({variant: 'default'})}
						>
							Back
						</Link>
					</div>
				</SheetHeader>
				<ContactForm contact={contact} />
			</>
		)
	}

	return <Contact contact={contact} />
}

export function ErrorBoundary() {
	const [query] = useQueryState('q')
	return (
		<Error statusCode={404}>
			<Error.Title>Contact not found</Error.Title>
			<Error.Message>
				The contact you're looking for doesn't exist
			</Error.Message>
			<Error.CTA to={`/contacts${serialize({q: query})}`}>
				Go back to contacts
			</Error.CTA>
		</Error>
	)
}
