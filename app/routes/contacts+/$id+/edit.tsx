import {invariantResponse} from '@epic-web/invariant'
import {
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {useLoaderData, useRouteLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import intelTelInputStylesheet from 'intl-tel-input/build/css/intlTelInput.css?url'
import {ContactAvatar} from '~/components/contacts/contact_avatar'
import {buttonVariants} from '~/components/ui/button'
import {Link} from '~/components/ui/link'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '~/components/ui/responsive-sheet'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {cn} from '~/utils/misc/misc'
import {ContactForm} from '../__contact_form'
import {ROUTE_ID, type LoaderReturnType} from './route'

export const handle = {
	breadcrumb: 'edit',
}

export const links: LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: intelTelInputStylesheet,
		},
	]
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
			title: 'Contact Edit | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Contact Edit | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/contacts/${data?.contactId}/edit`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const contactId = params.id
	invariantResponse(contactId, 'Contact ID is required', {status: 400})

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
	return {contactId, customFields, client}
}

export default function ContactEdit() {
	const {customFields, client} = useLoaderData<typeof loader>()
	const data = useRouteLoaderData<LoaderReturnType>(ROUTE_ID)
	const contact = data?.contact
	if (!contact) throw new Response('Contact not found', {status: 404})

	return (
		<>
			<ResponsiveSheetHeader className="px-0">
				<div className="flex items-center justify-between gap-3">
					<div className="flex items-center gap-3">
						<ContactAvatar
							contact={contact}
							className={cn('font-semibold text-secondary size-20')}
						/>
						<div className="flex flex-col items-start">
							<ResponsiveSheetTitle
								id="slide-over-heading"
								className="text-xl font-bold text-gray-900 sm:text-2xl"
							>
								{capitalCase(
									`${contact.firstName} ${contact.lastName || ''}`,
								).trim()}
							</ResponsiveSheetTitle>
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
			</ResponsiveSheetHeader>
			<ContactForm
				client={client}
				contact={contact}
				clientCustomFields={customFields}
			/>
		</>
	)
}
