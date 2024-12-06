import {invariantResponse} from '@epic-web/invariant'
import {ViewFieldType} from '@prisma/client'
import {data, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const guestViewId = params.id
	const url = new URL(request.url)
	const searchParams = url.searchParams
	const contactId = searchParams.get('contactId')
	invariantResponse(guestViewId, 'ID is required', {status: 400})
	invariantResponse(contactId, 'Contact ID is required', {status: 400})

	const guestView = await prisma.guestView.findUnique({
		where: {id: guestViewId, clientId: client.id},
		select: {
			clientId: true,
			guestViewFields: {
				select: {
					fieldType: true,
					customFieldId: true,
					coreField: true,
					customField: {
						select: {
							id: true,
							name: true,
							label: true,
							datatype: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(guestView, 'View not found', {status: 404})

	const customFieldIds = guestView.guestViewFields
		.filter(field => field.fieldType === ViewFieldType.CUSTOM)
		.map(field => field.customFieldId)
		.filter((id): id is string => id !== null)

	const contact = await prisma.contact.findUnique({
		where: {
			clientId: guestView.clientId,
			id: contactId,
		},
		select: {
			...guestView.guestViewFields
				.filter(field => field.fieldType === ViewFieldType.CORE)
				.reduce(
					(acc, field) => ({
						...acc,
						[field.coreField?.toLowerCase() ?? '']: true,
					}),
					{},
				),
		},
	})
	const customFields = await prisma.customField.findMany({
		where: {
			id: {
				in: customFieldIds,
			},
		},
		select: {
			id: true,
			name: true,
			label: true,
			datatype: true,
			defaultData: true,
			contactCustomFields: {
				select: {
					data: true,
					id: true,
					contactId: true,
					customFieldId: true,
				},
				where: {
					contactId,
				},
			},
		},
	})
	invariantResponse(contact, 'Contact not found', {status: 404})

	return data({
		contact,
		customFields,
	})
}
