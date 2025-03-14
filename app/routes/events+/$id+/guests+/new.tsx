import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {ContactNew} from '~/components/contact_new'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests/guests.server'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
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
	return {customFields, guestListFieldInfos, client}
}

export default function NewGuest() {
	const {customFields, client, guestListFieldInfos} =
		useLoaderData<typeof loader>()
	return (
		<ContactNew
			client={client}
			customFields={customFields}
			guestListFieldInfos={guestListFieldInfos}
		/>
	)
}
