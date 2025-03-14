import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {auth} from '@trigger.dev/sdk/v3'
import {TriggerAuthContext} from 'node_modules/@trigger.dev/react-hooks/dist/esm/contexts'
import {ContactNew} from '~/components/contact_new'
import {enrichTask} from '~/tasks/enrich-task'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests/guests.server'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client, user} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const searchParams = new URL(request.url).searchParams
	const text = searchParams.get('text')
	const result = text
		? await enrichTask.trigger({
				text,
				clientId: client.id,
				userId: user.id,
				eventId,
			})
		: null
	const accessToken = result
		? await auth.createPublicToken({
				scopes: {read: {runs: [result.id]}},
			})
		: null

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
	return {
		customFields,
		guestListFieldInfos,
		client,
		accessToken,
		runId: result?.id,
	}
}

export default function NewGuest() {
	const {customFields, client, guestListFieldInfos, accessToken, runId} =
		useLoaderData<typeof loader>()

	return accessToken && runId ? (
		<TriggerAuthContext.Provider value={{accessToken}}>
			<ContactNew
				client={client}
				customFields={customFields}
				guestListFieldInfos={guestListFieldInfos}
				runId={runId}
				accessToken={accessToken}
			/>
		</TriggerAuthContext.Provider>
	) : (
		<ContactNew
			client={client}
			customFields={customFields}
			guestListFieldInfos={guestListFieldInfos}
		/>
	)
}
