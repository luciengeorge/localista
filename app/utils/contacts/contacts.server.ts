import {type Contact, type Prisma, type PrismaClient} from '@prisma/client'
import {type DefaultArgs} from '@prisma/client/runtime/library'
import {type Params} from '@remix-run/react'
import {prisma} from '../data/db.server'
import {PAGE_SIZE} from './contacts'
import {ContactFormSchema} from './schemas'

export async function fetchContacts({
	request,
	params,
	clientId,
}: {
	request: Request
	params: Params
	clientId: string
}) {
	const url = new URL(request.url)
	const pathname = url.pathname
	const searchParams = url.searchParams
	const searchQuery = searchParams.get('q')?.trim() || undefined
	const direction = searchParams.get('direction') || 'asc'
	const parsedDirection = ['asc', 'desc'].includes(direction)
		? direction
		: 'asc'
	const pageDirection = searchParams.get('pageDirection')
	const cursor = searchParams.get('cursor')
	const limit = PAGE_SIZE
	const sortBy = Object.keys(ContactFormSchema.shape).includes(
		searchParams.get('sortBy') || '',
	)
		? searchParams.get('sortBy')
		: 'firstName'
	const isPrevious = pageDirection === 'prev'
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

	const search = searchQuery
		?.trim()
		.replace(/(\s+|\W+)/g, ' ')
		.split(/\s+/)
		.filter(Boolean)
		.join(' & ')
	const where: Prisma.ContactWhereInput = searchQuery
		? {
				...baseWhere,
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
		: baseWhere

	const firstPossibleContact = await prisma.contact.findFirst({
		where,
		orderBy: [
			{
				[sortBy as keyof Prisma.ContactOrderByWithRelationInput]:
					parsedDirection,
			},
			{id: 'asc'},
		],
		select: {id: true},
	})

	const contacts = await prisma.contact.findMany({
		take: isPrevious ? -limit : limit,
		cursor: cursor ? {id: cursor} : undefined,
		skip: cursor ? 1 : 0,
		where,
		include: {
			contactCustomFields: {
				select: {
					id: true,
					customFieldId: true,
					data: true,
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
						select: {name: true},
					},
				},
			},
		},
		orderBy: [
			{
				[sortBy as keyof Prisma.ContactOrderByWithRelationInput]:
					parsedDirection,
			},
			{id: 'asc'},
		],
	})

	const previousCursor =
		firstPossibleContact?.id === contacts[0]?.id ? undefined : contacts[0]?.id
	const nextCursor = contacts[contacts.length - 1]?.id

	return {
		contacts,
		nextCursor,
		previousCursor,
		searchQuery,
	}
}

export async function findExistingContact({
	clientId,
	contactId,
	email,
	instagramHandle,
	select,
}: {
	clientId: string
	contactId?: string
	email?: string
	instagramHandle?: string
	select: Prisma.ContactSelect
}) {
	if (contactId) {
		return await prisma.contact.findUnique({
			where: {
				id: contactId,
				clientId,
			},
			select,
		})
	}

	if (email) {
		return await prisma.contact.findUnique({
			where: {
				clientId_email: {
					clientId,
					email,
				},
			},
			select,
		})
	}

	if (instagramHandle) {
		return await prisma.contact.findFirst({
			where: {
				clientId,
				instagramHandle,
			},
			select,
		})
	}

	return null
}

type UpsertContactArgs<T> = {
	tx: Omit<
		PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>,
		'$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
	>
	clientId: string
	existingContact?: Contact | null
	email?: string | null
	create: Prisma.ContactCreateInput
	update: Prisma.ContactUpdateInput
	select: T
}

export async function upsertContact<T extends Prisma.ContactSelect>({
	tx,
	clientId,
	existingContact,
	email,
	create,
	update,
	select,
}: UpsertContactArgs<T>) {
	const contact = existingContact || {id: '__new_contact__', email: null}
	if (contact.id === '__new_contact__' && email) {
		return await tx.contact.upsert({
			where: {
				clientId_email: {
					clientId,
					email,
				},
			},
			create,
			update,
			select,
		})
	}

	if (contact.id === '__new_contact__' && !email) {
		return await tx.contact.create({
			data: create,
			select,
		})
	}

	const existingContactWithEmail = email
		? await findExistingContact({
				clientId,
				email,
				select: {
					id: true,
					email: true,
					firstName: true,
					lastName: true,
					companyName: true,
					companyPosition: true,
					linkedinProfileUrl: true,
				},
			})
		: null

	if (
		existingContactWithEmail?.email &&
		email &&
		existingContactWithEmail.email === email
	) {
		return await tx.contact.update({
			where: {
				clientId_email: {
					clientId,
					email,
				},
			},
			data: {
				firstName: existingContactWithEmail.firstName || update.firstName,
				lastName: existingContactWithEmail.lastName || update.lastName,
				companyName: existingContactWithEmail.companyName || update.companyName,
				companyPosition:
					existingContactWithEmail.companyPosition || update.companyPosition,
				linkedinProfileUrl:
					existingContactWithEmail.linkedinProfileUrl ||
					update.linkedinProfileUrl,
			},
			select,
		})
	}

	return await tx.contact.update({
		where: {
			id: contact.id,
			clientId,
		},
		data: update,
		select,
	})
}
