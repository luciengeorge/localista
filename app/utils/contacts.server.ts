import {type CustomField, type Prisma} from '@prisma/client'
import {type Params} from '@remix-run/react'
import {PAGE_SIZE} from '~/routes/contacts'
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
	const searchQuery = searchParams.get('q')?.trim() || undefined
	const paginationDirection = searchParams.get('direction')
	const cursor = searchParams.get('cursor')
	const limit = PAGE_SIZE
	const sortBy = Object.keys(ContactFormSchema.shape).includes(
		searchParams.get('sortBy') || '',
	)
		? searchParams.get('sortBy')
		: 'firstName'

	const isPrevious = paginationDirection === 'prev'
	const take = isPrevious ? -(limit + 1) : limit + 1
	const sortDirection = isPrevious ? 'desc' : 'asc'
	const baseWhere: Prisma.ContactWhereInput = {
		clientId,
		...(pathname.includes('/groups') && params.id
			? {
					members: {
						some: {groupId: params.id},
					},
				}
			: {}),
	}

	const search = searchQuery?.split(' ').filter(Boolean).join(' & ')
	const searchWhere: Prisma.ContactWhereInput = searchQuery
		? {
				OR: [
					{
						firstName: {
							search,
							mode: 'insensitive',
						},
					},
					{
						lastName: {
							search,
							mode: 'insensitive',
						},
					},
					{
						email: {
							contains: searchQuery,
							mode: 'insensitive',
						},
					},
					{
						instagramHandle: {
							contains: searchQuery,
							mode: 'insensitive',
						},
					},
					{
						description: {
							search,
							mode: 'insensitive',
						},
					},
				],
			}
		: {}

	const customFieldsWhere: Prisma.ContactWhereInput = searchQuery
		? {
				contactCustomFields: {
					some: {
						data: {
							path: ['value'],
							string_contains: searchQuery,
						},
					},
				},
			}
		: {}

	const where: Prisma.ContactWhereInput = {
		AND: [baseWhere, searchWhere, customFieldsWhere].filter(Boolean),
	}

	const contacts = await prisma.contact.findMany({
		take,
		cursor: cursor ? {id: cursor} : undefined,
		skip: cursor ? 1 : 0,
		omit: {createdAt: true, updatedAt: true, igsid: true, clientId: true},
		where,
		include: {
			client: {
				select: {
					customFields: {
						where: {
							id: {in: visibleCustomFields.map(cf => cf.id)},
						},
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
						select: {name: true},
					},
				},
			},
		},
		orderBy: [
			{
				[sortBy as keyof Prisma.ContactOrderByWithRelationInput]: sortDirection,
			},
			{id: sortDirection},
		],
	})

	const firstPossibleContact = await prisma.contact.findFirst({
		where,
		orderBy: [
			{
				[sortBy as keyof Prisma.ContactOrderByWithRelationInput]: 'asc',
			},
			{id: 'asc'},
		],
		select: {id: true},
	})

	let items = [...contacts]
	if (isPrevious) {
		items.reverse()
	}

	const hasMore = items.length > limit
	if (hasMore) {
		items = items.slice(0, limit)
	}

	const nextCursor = hasMore ? contacts[contacts.length - 1].id : undefined
	const previousCursor =
		firstPossibleContact?.id !== contacts[0]?.id ? contacts[0]?.id : undefined

	return {contacts, nextCursor, previousCursor, searchQuery}
}
