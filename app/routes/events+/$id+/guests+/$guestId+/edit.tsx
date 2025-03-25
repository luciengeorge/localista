import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {motion} from 'motion/react'
import {ContactEdit} from '~/components/contacts/contact_edit'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests/guests.server'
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

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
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
					owner: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
					contactCustomFields: {
						select: {
							id: true,
							data: true,
							customFieldId: true,
							contactId: true,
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
					company: {
						select: {
							id: true,
							name: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(guest, 'Guest not found', {status: 404})

	const searchParams = new URL(request.url).searchParams
	const runId = searchParams.get('runId') ?? undefined
	const accessToken = searchParams.get('accessToken') ?? undefined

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

	const guestListFieldInfos = await getGuestlistFieldInfos(guest.eventId)
	return {guest, guestListFieldInfos, customFields, client, accessToken, runId}
}

export default function GuestEdit() {
	const {guest, guestListFieldInfos, customFields, accessToken, runId} =
		useLoaderData<typeof loader>()
	const contact = guest.contact

	return (
		<motion.div
			initial={{opacity: 0}}
			animate={{opacity: 1}}
			transition={{duration: 0.1, ease: 'easeInOut'}}
			className="relative flex flex-col justify-between mt-0 !h-[0px] grow"
		>
			<ContactEdit
				contact={contact}
				customFields={customFields}
				guestListFieldInfos={guestListFieldInfos}
				accessToken={accessToken}
				runId={runId}
			/>
		</motion.div>
	)
}
