import {type CustomField} from '@prisma/client'
import {type Params} from '@remix-run/react'
import {BASE, PAGE_SIZE} from '~/routes/contacts'
import {ContactFormSchema} from '~/routes/contacts+/__contact_form'
import {prisma} from './db.server'

export async function fetchContacts({
	request,
	params,
	clientId,
	visibleCustomFields,
}: {
	request: Request
	params: Params
	clientId: string
	visibleCustomFields: Array<Pick<CustomField, 'id'>>
}) {
	const url = new URL(request.url)
	const pathname = url.pathname
	const searchParams = url.searchParams
	const searchQuery = searchParams.get('q') || undefined
	const page = searchParams.get('page') || '1'
	const sortBy = searchParams.get('sortBy') || 'firstName'
	const parsedSortBy = Object.keys(ContactFormSchema.shape).includes(sortBy)
		? sortBy
		: 'firstName'
	const direction = searchParams.get('direction') || 'asc'
	const parsedDirection = ['asc', 'desc'].includes(direction)
		? direction
		: 'asc'
	const pageNumber = parseInt(page, BASE)
	const query = searchQuery?.trim().split(' ').join(' & ')
	const filter = query
		? {
				OR: [
					{firstName: {search: query}},
					{lastName: {search: query}},
					{email: {search: query}},
					{instagramHandle: {search: query}},
					{description: {search: query}},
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
			clientId,
			...filter,
			...(pathname.includes('/groups') && params.id
				? {
						members: {
							some: {
								groupId: params.id,
							},
						},
					}
				: {}),
		},
	})
	const totalPages = Math.ceil(totalContactCount / PAGE_SIZE)
	const contacts = prisma.contact
		.findMany({
			take: PAGE_SIZE,
			skip: (pageNumber - 1) * PAGE_SIZE,
			where: {
				clientId,
				...filter,
				...(pathname.includes('/groups') && params.id
					? {
							members: {
								some: {
									groupId: params.id,
								},
							},
						}
					: {}),
			},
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
		})
		.catch(err => console.log({contactFetchError: err}))

	return {contacts, totalPages, searchQuery}
}
