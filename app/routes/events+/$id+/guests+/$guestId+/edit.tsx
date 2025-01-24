import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {ContactEdit} from '~/components/contact_edit'
import {prisma} from '~/utils/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests.server'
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
			title: 'Edit Guest | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Edit Guest | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.guest.eventId}/guests/${data?.guest.id}/edit`,
		},
	]
}

export async function loader({params}: LoaderFunctionArgs) {
	const guestId = params.guestId
	invariantResponse(guestId, 'Guest ID is required', {status: 400})
	const guest = await prisma.guest.findUnique({
		where: {
			id: guestId,
		},
		select: {
			id: true,
			eventId: true,
			plusOnes: true,
			rating: true,
			contact: {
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
										where: {contact: {guests: {some: {id: guestId}}}},
										select: {
											id: true,
											data: true,
											customFieldId: true,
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
								select: {url: true},
							},
						},
					},
					contactTags: {
						select: {
							id: true,
							tag: {
								select: {
									id: true,
									name: true,
								},
							},
						},
					},
				},
			},
		},
	})
	invariantResponse(guest, 'Guest not found', {status: 404})

	const guestListFieldInfos = await getGuestlistFieldInfos(guest.eventId)
	return {guest, guestListFieldInfos}
}

export default function GuestEdit() {
	const {guest, guestListFieldInfos} = useLoaderData<typeof loader>()
	const contact = guest.contact

	return (
		<ContactEdit
			contact={contact}
			guest={guest}
			guestListFieldInfos={guestListFieldInfos}
		/>
	)
}
