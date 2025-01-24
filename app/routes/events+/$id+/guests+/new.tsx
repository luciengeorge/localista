import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {ContactNew} from '~/components/contact_new'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests.server'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client, user} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			...(user.admin ? {} : {clientId: client.id}),
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const customFields = await prisma.customField.findMany({
		where: {clientId: client.id},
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
	})
	const guestListFieldInfos = await getGuestlistFieldInfos(eventId)
	return {customFields, guestListFieldInfos}
}

export default function NewGuest() {
	const {customFields, guestListFieldInfos} = useLoaderData<typeof loader>()
	return (
		<ContactNew
			customFields={customFields}
			guestListFieldInfos={guestListFieldInfos}
		/>
	)
}
