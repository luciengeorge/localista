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
	const page = parseInt(searchParams.get('page') || '1', 10)
	const sortBy = Object.keys(ContactFormSchema.shape).includes(
		searchParams.get('sortBy') || '',
	)
		? searchParams.get('sortBy')
		: 'firstName'
	const direction = ['asc', 'desc'].includes(
		searchParams.get('direction') || '',
	)
		? (searchParams.get('direction') as Prisma.SortOrder)
		: 'asc'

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

	const orderBy: Prisma.ContactOrderByWithRelationInput = {
		[sortBy as keyof Prisma.ContactOrderByWithRelationInput]: direction,
	}

	const [totalContactCount, contacts] = await prisma.$transaction([
		prisma.contact.count({where}),
		prisma.contact.findMany({
			take: PAGE_SIZE,
			omit: {createdAt: true, updatedAt: true, igsid: true, clientId: true},
			skip: (page - 1) * PAGE_SIZE,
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
			orderBy,
		}),
	])

	const totalPages = Math.ceil(totalContactCount / PAGE_SIZE)

	return {contacts, totalPages, searchQuery}
}
