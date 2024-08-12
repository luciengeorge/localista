import {type CustomField} from '@prisma/client'
import {BASE, PAGE_SIZE} from '~/routes/contacts'
import {requireUser} from './auth.server'
import {contactsCookieKey, contactsStorage, pathKey} from './crm.server'
import {prisma} from './db.server'
import {ContactSchema} from './salesforce/schema.server'

export async function fetchContacts(
	request: Request,
	visibleCustomFields: Array<Pick<CustomField, 'id'>>,
) {
	const {client} = await requireUser(request)
	const url = new URL(request.url)
	const searchParams = url.searchParams
	const searchQuery = searchParams.get('q') || undefined
	const page = searchParams.get('page') || '1'
	const sortBy = searchParams.get('sortBy') || 'firstName'
	const parsedSortBy = Object.keys(ContactSchema).includes(sortBy)
		? sortBy
		: 'firstName'
	const direction = searchParams.get('direction') || 'asc'
	const parsedDirection = ['asc', 'desc'].includes(direction)
		? direction
		: 'asc'
	const pageNumber = parseInt(page, BASE)
	const filter = searchQuery
		? {
				OR: [
					{firstName: {search: searchQuery}},
					{lastName: {search: searchQuery}},
					{email: {search: searchQuery}},
					{instagramHandle: {search: searchQuery}},
					{description: {search: searchQuery}},
					{
						contactCustomFields: {
							some: {
								data: {
									path: ['value'],
									string_contains: searchQuery,
								},
							},
						},
					},
				],
			}
		: {}

	const totalContactCount = await prisma.contact.count({
		where: {
			clientId: client.id,
			...filter,
		},
		cacheStrategy: {
			ttl: 60,
			swr: 60,
		},
	})
	const totalPages = Math.ceil(totalContactCount / PAGE_SIZE)
	const contacts = await prisma.contact.findMany({
		take: PAGE_SIZE,
		skip: (pageNumber - 1) * PAGE_SIZE + 1,
		where: {clientId: client.id, ...filter},
		omit: {createdAt: true, updatedAt: true},
		include: {
			client: {
				select: {
					customFields: {
						where: {id: {in: visibleCustomFields.map(cf => cf.id)}},
						select: {
							id: true,
							name: true,
							label: true,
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
						orderBy: {createdAt: 'asc'},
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
							name: true,
						},
					},
				},
			},
		},
		orderBy: {[parsedSortBy]: parsedDirection},
		cacheStrategy: {
			ttl: 60,
			swr: 60,
		},
	})

	const contactsSession = await contactsStorage.getSession(
		request.headers.get('cookie'),
	)
	const pathname = url.pathname
	const cookiePath = contactsSession.get(pathKey)
	if (cookiePath !== pathname) {
		contactsSession.unset(pathKey)
		contactsSession.unset(contactsCookieKey)
	}
	const selectedContactIds = contactsSession.get(contactsCookieKey)
		? JSON.parse(contactsSession.get(contactsCookieKey))
		: []

	return {contacts, totalPages, selectedContactIds, contactsSession}
}
